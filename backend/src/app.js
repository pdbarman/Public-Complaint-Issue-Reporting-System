const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const user = require('./models/user.model')
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors());
app.post ('/api/signup', async (req, res) => {
    try {
         const { Fullname, email, password } = req.body;
        if (!Fullname || !email || !password) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters.' });
        }

        const existingUser = await user.findOne({ email: email.toLowerCase().trim() });
        if (existingUser) {
            return res.status(409).json({ message: 'Email is already registered.' });
        }

        const newUser = new user({ Fullname, email, password });
        await newUser.save();

        res.status(201).json({
            message: 'Account created successfully!',
            user: { id: newUser._id, Fullname: newUser.Fullname, email: newUser.email },
        });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ message: 'Server error during signup.' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const foundUser = await user.findOne({ email: email.toLowerCase().trim() });
        if (!foundUser) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const isMatch = await foundUser.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        res.status(200).json({
            message: 'Login successful!',
            user: { id: foundUser._id, Fullname: foundUser.Fullname, email: foundUser.email },
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Server error during login.' });
    }
});




module.exports = app;