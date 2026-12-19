const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const User = require('./models/user.model');
const complaintRoutes = require('./routes/complaint.routes');
const adminRoutes = require('./routes/admin.routes');
const officerRoutes = require('./routes/officer.routes');
const errorHandler = require('./middleware/error.middleware');

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors());

const signToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

app.post('/api/signup', async (req, res, next) => {
  try {
    const { Fullname, email, password } = req.body;

    if (!Fullname || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email is already registered.' });
    }

    const newUser = await User.create({
      Fullname: Fullname.trim(),
      email: normalizedEmail,
      password,
    });

    const token = signToken(newUser._id);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: {
        id: newUser._id,
        Fullname: newUser.Fullname,
        email: newUser.email,
      },
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const foundUser = await User.findOne({ email: normalizedEmail });

    if (!foundUser) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await foundUser.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(foundUser._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: foundUser._id,
        Fullname: foundUser.Fullname,
        email: foundUser.email,
      },
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/officer', officerRoutes);

app.use(errorHandler);

module.exports = app;