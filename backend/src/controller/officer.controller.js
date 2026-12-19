
const Complaint = require("../models/complaint.model");
const User = require("../models/user.model");
const asyncHandler = require("../utils/asyncHandler");
const createNotification = require("../utils/createNotification");

// GET ASSIGNED COMPLAINTS
const getAssignedComplaints = asyncHandler(async (req, res) => {
  const assignmentField =
    req.user.role === "worker" ? "assignedWorker" : "assignedOfficer";

  const complaints = await Complaint.find({
    [assignmentField]: req.user._id,
  })
    .populate("citizen", "name email")
    .populate("department", "name city")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: complaints.length,
    complaints,
  });
});

// UPDATE COMPLAINT STATUS
const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status, message } = req.body;

  const allowedStatuses = [
    "under_review",
    "in_progress",
    "resolved",
  ];

  if (!allowedStatuses.includes(status)) {
    res.status(400);
    throw new Error("Invalid complaint status.");
  }

  const assignmentField =
    req.user.role === "worker" ? "assignedWorker" : "assignedOfficer";

  const complaint = await Complaint.findOne({
    _id: req.params.id,
    [assignmentField]: req.user._id,
  });

  if (!complaint) {
    res.status(404);
    throw new Error("Assigned complaint not found.");
  }

  if (["resolved", "rejected"].includes(complaint.status)) {
    res.status(400);
    throw new Error("This complaint is already closed.");
  }

  if (status === "resolved" && req.user.role === "worker") {
    res.status(403);
    throw new Error("Only an officer can mark the complaint as resolved.");
  }

  complaint.status = status;

  complaint.timeline.push({
    status,
    message: message || `Complaint status changed to ${status}.`,
    updatedBy: req.user._id,
  });

  await complaint.save();

  if (status === "resolved" && complaint.assignedWorker) {
    await User.findByIdAndUpdate(complaint.assignedWorker, {
      availability: "available",
    });
  }

  await createNotification(
    complaint.citizen,
    complaint._id,
    `Your complaint status is now ${status}.`
  );

  res.json({
    success: true,
    message: "Complaint status updated.",
    complaint,
  });
});

module.exports = {
  getAssignedComplaints,
  updateComplaintStatus,
};
