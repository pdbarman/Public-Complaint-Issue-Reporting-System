const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "road",
        "water",
        "electricity",
        "garbage",
        "drainage",
        "public-park",
        "other",
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ["Low", "Medium", "Critical"],
      default: "Medium",
    },
    language: {
      type: String,
      default: "English",
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedWorker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    location: {
      address: {
        type: String,
        required: true,
      },
      landmark: {
        type: String,
        default: "",
      },
      areaType: {
        type: String,
        default: "",
      },
      ward: {
        type: String,
        default: "",
      },
      city: {
        type: String,
        required: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator: function (value) {
            return (
              Array.isArray(value) &&
              value.length === 2 &&
              value[0] >= -180 &&
              value[0] <= 180 &&
              value[1] >= -90 &&
              value[1] <= 90
            );
          },
          message: "Coordinates must be [longitude, latitude].",
        },
      },
    },
    image: {
      url: String,
      fileId: String,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "under_review",
        "assigned",
        "in_progress",
        "resolved",
        "rejected",
      ],
      default: "pending",
    },
    timeline: [
      {
        status: {
          type: String,
          required: true,
        },
        message: {
          type: String,
          default: "",
        },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    feedback: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
      },
      comment: String,
    },
  },
  { timestamps: true }
);

complaintSchema.index({ citizen: 1, createdAt: -1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ department: 1, status: 1 });

module.exports = mongoose.model("Complaint", complaintSchema);