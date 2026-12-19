const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const asyncHandler = require("../utils/asyncHandler");

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// REGISTER (SIGNUP)
const register = asyncHandler(async (req, res) => {
  const { Fullname, email, password } = req.body;

  if (!Fullname || !email || !password) {
    res.status(400);
    throw new Error("All fields are required.");
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error("Password must be at least 6 characters.");
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    res.status(409);
    throw new Error("Email is already registered.");
  }

  const user = await User.create({
    Fullname: Fullname.trim(),
    email: normalizedEmail,
    password,
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    message: "Account created successfully!",
    token,
    user: {
      id: user._id,
      Fullname: user.Fullname,
      email: user.email,
    },
  });
});

// LOGIN
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required.");
  }

  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    res.status(401);
    throw new Error("Invalid email or password.");
  }

  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    res.status(401);
    throw new Error("Invalid email or password.");
  }

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    message: "Login successful!",
    token,
    user: {
      id: user._id,
      Fullname: user.Fullname,
      email: user.email,
    },
  });
});

// GET CURRENT USER
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      Fullname: req.user.Fullname,
      email: req.user.email,
    },
  });
});

module.exports = {
  register,
  login,
  getMe,
};