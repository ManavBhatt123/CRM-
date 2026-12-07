import asyncHandler from "../../utils/asyncHandler.js";

import {
  createDeal,
  getAllDeals,
  getDealById,
  updateDeal,
  deleteDeal,
} from "./deal.service.js";

export const createDealController = asyncHandler(async (req, res) => {
  const deal = await createDeal(req.body);

  return res.status(201).json({
    success: true,
    message: "Deal created successfully",
    data: { deal },
  });
});

export const getAllDealsController = asyncHandler(async (req, res) => {
  const deals = await getAllDeals();

  return res.status(200).json({
    success: true,
    data: { deals },
  });
});

export const getDealByIdController = asyncHandler(async (req, res) => {
  const deal = await getDealById(req.params.id);

  return res.status(200).json({
    success: true,
    data: { deal },
  });
});

export const updateDealController = asyncHandler(async (req, res) => {
  const deal = await updateDeal(req.params.id, req.body);

  return res.status(200).json({
    success: true,
    message: "Deal updated successfully",
    data: { deal },
  });
});

export const deleteDealController = asyncHandler(async (req, res) => {
  await deleteDeal(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Deal deleted successfully",
  });
});
