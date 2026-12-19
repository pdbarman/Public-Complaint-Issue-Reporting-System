const Notification = require("../models/notification.model");

const createNotification = async (userId, complaintId, message) => {
    return Notification.create({
        user: userId,
        complaint: complaintId,
        message,
    });
};

module.exports = createNotification;