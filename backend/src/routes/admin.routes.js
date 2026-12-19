const express = require("express");
const router = express.Router();
const {
  createDepartment,
  getDepartments,
  createStaff,
  getAllComplaints,
  assignComplaint,
} = require("../controller/admin.controller");

const protect = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");

router.use(protect, authorizeRoles("admin"));

router.post("/departments", createDepartment);
router.get("/departments", getDepartments);
router.post("/staff", createStaff);
router.get("/complaints", getAllComplaints);
router.patch("/complaints/:id/assign", assignComplaint);

module.exports = router;