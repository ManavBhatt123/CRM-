import asyncHandler from "../../utils/asyncHandler.js";

import {
  createContact,
  getAllContacts,
  getContactById,
  updateContact,
  deleteContact,
} from "./contact.service.js";

// Create Contact
export const createContactController = asyncHandler(async (req, res) => {
  const contact = await createContact(req.body, req.user);

  return res.status(201).json({
    success: true,
    message: "Contact created successfully",
    data: { contact },
  });
});

// Get All Contacts
export const getAllContactsController = asyncHandler(async (req, res) => {
  const result = await getAllContacts(req.user, req.query);

  return res.status(200).json({
    success: true,
    data: {
      contacts: result.contacts,
      pagination: result.pagination,
    },
  });
});

// Get Contact By ID
export const getContactByIdController = asyncHandler(async (req, res) => {
  const contact = await getContactById(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    data: { contact },
  });
});

// Update Contact
export const updateContactController = asyncHandler(async (req, res) => {
  const contact = await updateContact(req.params.id, req.body, req.user);

  return res.status(200).json({
    success: true,
    message: "Contact updated successfully",
    data: { contact },
  });
});

// Delete Contact
export const deleteContactController = asyncHandler(async (req, res) => {
  await deleteContact(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Contact deleted successfully",
  });
});
