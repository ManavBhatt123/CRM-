import asyncHandler from "../../utils/asyncHandler.js";

import {
  createDeal,
  getAllDeals,
  getDealById,
  updateDeal,
  deleteDeal,
} from "./deal.service.js";

// Create Deal
export const createDealController = asyncHandler(async (req, res) => {
  const deal = await createDeal(req.body, req.user);

  return res.status(201).json({
    success: true,
    message: "Deal created successfully",
    data: { deal },
  });
});

// Get All Deals
export const getAllDealsController = asyncHandler(async (req, res) => {
  const result = await getAllDeals(req.user, req.query);

  return res.status(200).json({
    success: true,
    data: {
      deals: result.deals,
      pagination: result.pagination,
    },
  });
});

// Get Deal By ID
export const getDealByIdController = asyncHandler(async (req, res) => {
  const deal = await getDealById(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    data: { deal },
  });
});

// Update Deal
export const updateDealController = asyncHandler(async (req, res) => {
  const deal = await updateDeal(req.params.id, req.body, req.user);

  return res.status(200).json({
    success: true,
    message: "Deal updated successfully",
    data: { deal },
  });
});

// Delete Deal
export const deleteDealController = asyncHandler(async (req, res) => {
  await deleteDeal(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Deal deleted successfully",
  });
});
