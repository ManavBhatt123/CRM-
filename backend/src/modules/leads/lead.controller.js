import {
  createLead,
  getAllLeads,
  getLeadById,
  updateLead,
  deleteLead,
} from "./lead.service.js";

import asyncHandler from "../../utils/asyncHandler.js";

// Create Lead
export const createLeadController = asyncHandler(async (req, res) => {
  const lead = await createLead(req.body, req.user);

  return res.status(201).json({
    success: true,
    message: "Lead created successfully",
    data: { lead },
  });
});

// Get All Leads
export const getAllLeadsController = asyncHandler(async (req, res) => {
  const result = await getAllLeads(req.user, req.query);

  return res.status(200).json({
    success: true,
    data: {
      leads: result.leads,
      pagination: result.pagination,
    },
  });
});

// Get Lead By ID
export const getLeadByIdController = asyncHandler(async (req, res) => {
  const lead = await getLeadById(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    data: { lead },
  });
});

// Update Lead
export const updateLeadController = asyncHandler(async (req, res) => {
  const lead = await updateLead(req.params.id, req.body, req.user);

  return res.status(200).json({
    success: true,
    message: "Lead updated successfully",
    data: { lead },
  });
});

// Delete Lead
export const deleteLeadController = asyncHandler(async (req, res) => {
  await deleteLead(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Lead deleted successfully",
  });
});
