import asyncHandler from "../../utils/asyncHandler.js";

import {
  createContact,
  getAllContacts,
  getContactById,
  updateContact,
  deleteContact,
} from "./contact.service.js";

export const createContactController = asyncHandler(async (req, res) => {
  const contact = await createContact(req.body);

  return res.status(201).json({
    success: true,
    message: "Contact created successfully",
    data: { contact },
  });
});

export const getAllContactsController = asyncHandler(async (req, res) => {
  const contacts = await getAllContacts();

  return res.status(200).json({
    success: true,
    data: { contacts },
  });
});

export const getContactByIdController = asyncHandler(async (req, res) => {
  const contact = await getContactById(req.params.id);

  return res.status(200).json({
    success: true,
    data: { contact },
  });
});

export const updateContactController = asyncHandler(async (req, res) => {
  const contact = await updateContact(req.params.id, req.body);

  return res.status(200).json({
    success: true,
    message: "Contact updated successfully",
    data: { contact },
  });
});

export const deleteContactController = asyncHandler(async (req, res) => {
  await deleteContact(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Contact deleted successfully",
  });
});
