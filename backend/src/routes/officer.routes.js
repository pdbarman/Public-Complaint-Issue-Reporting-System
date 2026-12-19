const express = require("express");
const router = express.Router();

const {
  getAssignedComplaints,
  updateComplaintStatus,
} = require("../controller/officer.controller");

const protect = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");

router.use(protect, authorizeRoles("officer", "worker"));

router.get("/complaints", getAssignedComplaints);
router.patch("/complaints/:id/status", updateComplaintStatus);

module.exports = router;