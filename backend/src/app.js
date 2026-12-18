const express = require('express');
const cookieParser = require('cookie-parser');
const user = require('./models/user.model')
const app = express();

app.post ('')

app.use(express.json());
app.use(cookieParser());

module.exports = app;