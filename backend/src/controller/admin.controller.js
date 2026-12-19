
const Department = require("../models/department.model");
const Complaint = require("../models/complaint.model");
const User = require("../models/user.model");
const asyncHandler = require("../utils/asyncHandler");
const createNotification = require("../utils/createNotification");

// CREATE DEPARTMENT
const createDepartment = asyncHandler(async (req, res) => {
  const { name, description, city } = req.body;

  if (!name || !city) {
    res.status(400);
    throw new Error("Department name and city are required.");
  }

  const department = await Department.create({
    name,
    description,
    city,
  });

  res.status(201).json({
    success: true,
    department,
  });
});

// GET ALL DEPARTMENTS
const getDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find().sort({ name: 1 });

  res.json({
    success: true,
    departments,
  });
});

// CREATE OFFICER OR WORKER
const createStaff = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    city,
    role,
    departmentId,
    longitude,
    latitude,
  } = req.body;

  if (!name || !email || !password || !city || !role || !departmentId) {
    res.status(400);
    throw new Error("Please provide all required staff details.");
  }

  if (!["officer", "worker"].includes(role)) {
    res.status(400);
    throw new Error("Staff role must be officer or worker.");
  }

  if (password.length < 8) {
    res.status(400);
    throw new Error("Password must contain at least 8 characters.");
  }

  const department = await Department.findById(departmentId);

  if (!department) {
    res.status(404);
    throw new Error("Department not found.");
  }

  const existingUser = await User.findOne({
    email: email.toLowerCase(),
  });

  if (existingUser) {
    res.status(409);
    throw new Error("Email already registered.");
  }

  let location;

  if (longitude !== undefined && latitude !== undefined) {
    const lng = Number(longitude);
    const lat = Number(latitude);

    if (
      !Number.isFinite(lng) ||
      !Number.isFinite(lat) ||
      lng < -180 || lng > 180 ||
      lat < -90 || lat > 90
    ) {
      res.status(400);
      throw new Error("Invalid staff location.");
    }

    location = {
      type: "Point",
      coordinates: [lng, lat],
    };
  }

  const staff = await User.create({
    name,
    email,
    password,
    phone,
    city,
    role,
    department: departmentId,
    availability: role === "worker" ? "available" : "offline",
    ...(location && { location }),
  });

  res.status(201).json({
    success: true,
    message: `${role} account created successfully.`,
    staff: {
      id: staff._id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
      department: staff.department,
      city: staff.city,
    },
  });
});

// GET ALL COMPLAINTS
const getAllComplaints = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const complaints = await Complaint.find()
    .populate("citizen", "name email")
    .populate("department", "name city")
    .populate("assignedOfficer", "name email")
    .populate("assignedWorker", "name email")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const total = await Complaint.countDocuments();

  res.json({
    success: true,
    page,
    totalPages: Math.ceil(total / limit),
    totalComplaints: total,
    complaints,
  });
});

// ASSIGN OFFICER AND/OR WORKER
const assignComplaint = asyncHandler(async (req, res) => {
  const { officerId, workerId } = req.body;

  const complaint = await Complaint.findById(req.params.id);

  if (!complaint) {
    res.status(404);
    throw new Error("Complaint not found.");
  }

  if (["resolved", "rejected"].includes(complaint.status)) {
    res.status(400);
    throw new Error("This complaint can no longer be assigned.");
  }

  if (!officerId && !workerId) {
    res.status(400);
    throw new Error("Provide an officerId or workerId.");
  }

  let officer;
  let worker;

  if (officerId) {
    officer = await User.findById(officerId);

    if (
      !officer ||
      officer.role !== "officer" ||
      (complaint.department &&
        officer.department?.toString() !== complaint.department.toString())
    ) {
      res.status(400);
      throw new Error("Invalid officer for this department.");
    }

    complaint.assignedOfficer = officer._id;
  }

  if (workerId) {
    worker = await User.findById(workerId);

    if (
      !worker ||
      worker.role !== "worker" ||
      worker.availability !== "available" ||
      (complaint.department &&
        worker.department?.toString() !== complaint.department.toString())
    ) {
      res.status(400);
      throw new Error("Worker is unavailable or belongs to another department.");
    }

    complaint.assignedWorker = worker._id;
    worker.availability = "busy";
    await worker.save();
  }

  complaint.status = "assigned";

  complaint.timeline.push({
    status: "assigned",
    message: "Complaint assigned by admin.",
    updatedBy: req.user._id,
  });

  await complaint.save();

  if (officer) {
    await createNotification(
      officer._id,
      complaint._id,
      `Complaint ${complaint.complaintId} has been assigned to you.`
    );
  }

  if (worker) {
    await createNotification(
      worker._id,
      complaint._id,
      `Complaint ${complaint.complaintId} has been assigned to you.`
    );
  }

  await createNotification(
    complaint.citizen,
    complaint._id,
    "Your complaint has been assigned to the department."
  );

  res.json({
    success: true,
    message: "Complaint assigned successfully.",
    complaint,
  });
});

module.exports = {
  createDepartment,
  getDepartments,
  createStaff,
  getAllComplaints,
  assignComplaint,
};
