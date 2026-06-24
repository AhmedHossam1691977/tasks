import Joi from "joi";

const egyptPhoneRegex = /^01[0125][0-9]{8}$/;

class UserValidation {
  createUser = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    phoneNumber: Joi.string().pattern(egyptPhoneRegex).optional(),
    password: Joi.string().min(6).max(128).required(),
    role: Joi.string().valid("ADMIN", "MEMBER").optional(),
  });

  updateMe = Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    phoneNumber: Joi.string().pattern(egyptPhoneRegex).allow(null, "").optional(),
  }).or("name", "phoneNumber");

  updateUserById = Joi.object({
    id: Joi.string().min(3).required(),
    name: Joi.string().min(2).max(100).optional(),
    phoneNumber: Joi.string().pattern(egyptPhoneRegex).allow(null, "").optional(),
  }).or("name", "phoneNumber");

  userIdParam = Joi.object({
    id: Joi.string().min(3).required(),
  });

  getUserById = Joi.object({
    id: Joi.string().min(3).required(),
  });

  listUsersQuery = Joi.object({
    page: Joi.number().integer().min(1).optional(),
    limit: Joi.number().integer().min(1).max(100).optional(),
    search: Joi.string().optional(),
    role: Joi.string().valid("ADMIN", "MEMBER").optional(),
    isActive: Joi.boolean().optional(),
  });

  updateUserStatus = Joi.object({
    id: Joi.string().min(3).required(),
    isActive: Joi.boolean().required(),
  });

  updateUser = Joi.object({
    id: Joi.string().min(3).required(),
    name: Joi.string().min(2).max(100).optional(),
    phoneNumber: Joi.string().pattern(egyptPhoneRegex).allow(null, "").optional(),
  }).or("name", "phoneNumber");
}

export const userValidation = new UserValidation();
