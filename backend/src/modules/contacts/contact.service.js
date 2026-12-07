import Contact from "./contact.model.js";
import ApiError from "../../utils/ApiError.js";

export const createContact = async (contactData) => {
  const contact = await Contact.create(contactData);
  return contact;
};

export const getAllContacts = async () => {
  return await Contact.find()
    .populate("account", "name industry")
    .populate("owner", "name email")
    .sort({ createdAt: -1 });
};

export const getContactById = async (contactId) => {
  const contact = await Contact.findById(contactId)
    .populate("account", "name industry")
    .populate("owner", "name email");

  if (!contact) {
    throw new ApiError(404, "Contact not found");
  }

  return contact;
};

export const updateContact = async (contactId, updates) => {
  const contact = await Contact.findByIdAndUpdate(contactId, updates, {
    new: true,
    runValidators: true,
  })
    .populate("account", "name industry")
    .populate("owner", "name email");

  if (!contact) {
    throw new ApiError(404, "Contact not found");
  }

  return contact;
};

export const deleteContact = async (contactId) => {
  const contact = await Contact.findByIdAndDelete(contactId);

  if (!contact) {
    throw new ApiError(404, "Contact not found");
  }

  return contact;
};
