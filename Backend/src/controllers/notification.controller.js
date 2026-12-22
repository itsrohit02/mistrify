import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import Notification from "../models/notification.model.js";
import LocationAlert from "../models/locationAlert.model.js";
import { normalizeLocation, normalizePincode } from "../services/location.service.js";

export const createLocationAlert = asyncHandler(async (req, res) => {
  if (req.user.role !== "user") throw new ApiError(403, "Only customers can create location alerts");
  const { location = "", city = "", area = "", pincode = "" } = req.body;
  if (!normalizeLocation(location) && !normalizeLocation(city) && !normalizeLocation(area) && !normalizePincode(pincode)) {
    throw new ApiError(400, "A location, city, area, or pincode is required");
  }

  const alert = await LocationAlert.findOneAndUpdate(
    {
      recipient: req.user._id,
      location: normalizeLocation(location),
      city: normalizeLocation(city),
      area: normalizeLocation(area),
      pincode: normalizePincode(pincode),
    },
    { isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return res
    .status(201)
    .json(new ApiResponse(201, { alert }, "You will be notified when a worker joins"));
});

export const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({
    recipient: req.user._id,
    type: { $ne: "new_message" },
  })
    .populate("relatedConversation", "participants status")
    .populate("relatedBooking", "_id status bookingCode")
    .sort({ createdAt: -1 })
    .limit(50);

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false,
    type: { $ne: "new_message" },
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { notifications, unreadCount }, "Notifications fetched"));
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found");

  return res.status(200).json(new ApiResponse(200, { notification }, "Notification marked as read"));
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  return res.status(200).json(new ApiResponse(200, null, "All notifications marked as read"));
});
