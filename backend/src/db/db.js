const mongoose = require('mongoose');


async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI)
  
    console.log("Connected to DataBase");
  }
   catch (error) {
    console.error('Error connecting to DataBase:', error);
  }
}

module.exports = connectDB; 