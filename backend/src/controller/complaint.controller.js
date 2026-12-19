
const { randomUUID } = require("crypto");

const Complaint = require("../models/complaint.model");
const Department = require("../models/department.model");
const User = require("../models/user.model");
const imagekit = require("../utils/imagekit");
const asyncHandler = require("../utils/asyncHandler");
const createNotification = require("../utils/createNotification");

// CREATE COMPLAINT
const createComplaint = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    departmentId,
    address,
    city,
    longitude,
    latitude,
  } = req.body;

  if (
    !title ||
    !description ||
    !category ||
    !address ||
    !city ||
    longitude === undefined ||
    latitude === undefined
  ) {
    res.status(400);
    throw new Error("Please provide all required complaint details.");
  }

  const lng = Number(longitude);
  const lat = Number(latitude);

  if (
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    lng < -180 ||
    lng > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    res.status(400);
    throw new Error("Invalid location coordinates.");
  }

  let department = null;

  if (departmentId) {
    department = await Department.findById(departmentId);

    if (!department) {
      res.status(404);
      throw new Error("Department not found.");
    }
  }

  let imageData = {};

  if (req.file) {
    const uploadedImage = await imagekit.upload({
      file: req.file.buffer,
      fileName: `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
      folder: "/civicconnect/complaints",
    });

    imageData = {
      url: uploadedImage.url,
      fileId: uploadedImage.fileId,
    };
  }

  const complaint = await Complaint.create({
    complaintId: `CMP-${randomUUID()}`,
    title,
    description,
    category,
    citizen: req.user._id,
    department: department ? department._id : null,
    location: {
      address,
      city,
      coordinates: [lng, lat],
    },
    image: imageData,
    timeline: [
      {
        status: "pending",
        message: "Complaint submitted successfully.",
        updatedBy: req.user._id,
      },
    ],
  });

  res.status(201).json({
    success: true,
    message: "Complaint submitted successfully.",
    complaint,
  });
});

// GET MY COMPLAINTS
const getMyComplaints = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const complaints = await Complaint.find({
    citizen: req.user._id,
  })
    .populate("department", "name city")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const total = await Complaint.countDocuments({
    citizen: req.user._id,
  });

  res.json({
    success: true,
    page,
    totalPages: Math.ceil(total / limit),
    totalComplaints: total,
    complaints,
  });
});

// GET SINGLE COMPLAINT
const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id)
    .populate("citizen", "name email")
    .populate("department", "name city")
    .populate("assignedOfficer", "name email")
    .populate("assignedWorker", "name email");

  if (!complaint) {
    res.status(404);
    throw new Error("Complaint not found.");
  }

  const isOwner =
    complaint.citizen._id.toString() === req.user._id.toString();

  const isAssigned =
    complaint.assignedOfficer?._id.toString() === req.user._id.toString() ||
    complaint.assignedWorker?._id.toString() === req.user._id.toString();

  if (!isOwner && !isAssigned && req.user.role !== "admin") {
    res.status(403);
    throw new Error("You cannot view this complaint.");
  }

  res.json({
    success: true,
    complaint,
  });
});

// CANCEL OWN PENDING COMPLAINT
const cancelComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findOne({
    _id: req.params.id,
    citizen: req.user._id,
  });

  if (!complaint) {
    res.status(404);
    throw new Error("Complaint not found.");
  }

  if (complaint.status !== "pending") {
    res.status(400);
    throw new Error("Only pending complaints can be cancelled.");
  }

  complaint.status = "rejected";

  complaint.timeline.push({
    status: "rejected",
    message: "Complaint cancelled by citizen.",
    updatedBy: req.user._id,
  });

  await complaint.save();

  res.json({
    success: true,
    message: "Complaint cancelled.",
    complaint,
  });
});

// FIND NEARBY AVAILABLE WORKERS
const getNearbyWorkers = asyncHandler(async (req, res) => {
  const { departmentId, longitude, latitude } = req.query;

  const lng = Number(longitude);
  const lat = Number(latitude);

  if (
    !departmentId ||
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    lng < -180 ||
    lng > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    res.status(400);
    throw new Error("Valid department and coordinates are required.");
  }

  const department = await Department.findById(departmentId);

  if (!department) {
    res.status(404);
    throw new Error("Department not found.");
  }

  const workers = await User.find({
    role: "worker",
    department: departmentId,
    availability: "available",
    location: {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [lng, lat],
        },
        $maxDistance: 10000,
      },
    },
  }).select("name department availability location");

  res.json({
    success: true,
    count: workers.length,
    workers,
  });
});

module.exports = {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  cancelComplaint,
  getNearbyWorkers,
};
