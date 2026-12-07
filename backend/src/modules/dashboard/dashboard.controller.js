import asyncHandler from "../../utils/asyncHandler.js";
import { getDashboardStats } from "./dashboard.service.js";

export const getDashboardStatsController = asyncHandler(async (req, res) => {
  const stats = await getDashboardStats(req.user);

  return res.status(200).json({
    success: true,
    message: "Dashboard statistics fetched successfully",
    data: { stats },
  });
});
