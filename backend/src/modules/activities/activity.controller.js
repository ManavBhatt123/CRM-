import asyncHandler from "../../utils/asyncHandler.js";

import {
  createActivity,
  getAllActivities,
  getActivityById,
  updateActivity,
  deleteActivity,
} from "./activity.service.js";

// Create Activity
export const createActivityController = asyncHandler(async (req, res) => {
  const activity = await createActivity(req.body, req.user);

  return res.status(201).json({
    success: true,
    message: "Activity created successfully",
    data: { activity },
  });
});

// Get All Activities
export const getAllActivitiesController = asyncHandler(async (req, res) => {
  const activities = await getAllActivities(req.user);

  return res.status(200).json({
    success: true,
    data: { activities },
  });
});

// Get Activity By ID
export const getActivityByIdController = asyncHandler(async (req, res) => {
  const activity = await getActivityById(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    data: { activity },
  });
});

// Update Activity
export const updateActivityController = asyncHandler(async (req, res) => {
  const activity = await updateActivity(req.params.id, req.body, req.user);

  return res.status(200).json({
    success: true,
    message: "Activity updated successfully",
    data: { activity },
  });
});

// Delete Activity
export const deleteActivityController = asyncHandler(async (req, res) => {
  await deleteActivity(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Activity deleted successfully",
  });
});
