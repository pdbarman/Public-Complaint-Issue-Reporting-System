const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
    departmentName: {
        type: String,
        required: true,
    },

    description: {
        type: String,
        default: "",
    },
    city: {
        type: String,
        required: true,
    },
},
{timestamps: true}
);

departmentSchema.index({ departmentName: 1, city: 1 }, { unique: true });

module.exports = mongoose.model('Department', departmentSchema);