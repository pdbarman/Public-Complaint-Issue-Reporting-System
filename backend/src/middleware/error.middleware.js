const multer = require("multer");
const errorHandler = (err,req,res,next) => {
    let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    let message = err.message || "Internal Server Error";

    if(err.name === "ValidationError") {
        statusCode = 400;
    }
    if(err.name === "CastError") {
        statusCode = 400;
        message = "Invalid ID.";
    }
    if(err.code === 11000) {
        statusCode = 409;
        message = "This record already exists."
    }
    if(err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Invalid or expired token.";
    }
    if(err instanceof multer.MulterError) {
        statusCode = 400;
        message = err.message;
    }

    res.status(statusCode).json({
        success : false,
        message,
    });
};

module.exports = errorHandler;