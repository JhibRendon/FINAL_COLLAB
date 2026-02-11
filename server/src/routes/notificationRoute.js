import express from "express";
import * as notificationController from "../controllers/notificationController.js";

const router = express.Router();

router.get("/:donorId", notificationController.getNotifications);
router.post("/", notificationController.createNotification);
router.put("/:notificationId/read", notificationController.markNotificationAsRead);
router.delete("/:notificationId", notificationController.deleteNotification);
router.delete("/donor/:donorId", notificationController.deleteAllNotificationsForDonor);

export default router;

