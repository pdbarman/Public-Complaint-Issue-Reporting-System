const express = require("express");
const router = express.Router();
const {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  cancelComplaint,
  getNearbyWorkers,
} = require("../controller/complaint.controller");

const protect = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");

router.post("/", protect, upload.single("image"), createComplaint);
router.get("/my", protect, getMyComplaints);
router.get("/nearby-workers", protect, getNearbyWorkers);
router.get("/:id", protect, getComplaintById);
router.patch("/:id/cancel", protect, cancelComplaint);

module.exports = router;