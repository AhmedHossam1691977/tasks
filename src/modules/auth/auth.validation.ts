import Joi from "joi";

const passwordSchema = Joi.string().min(6).max(128).required().messages({
  "string.base": "Password must be a string",
  "string.empty": "Password is required",
  "string.min": "Password must be at least 6 characters",
  "any.required": "Password is required",
});

const emailSchema = Joi.string().email().required().messages({
  "string.email": "Please provide a valid email",
  "string.empty": "Email is required",
  "any.required": "Email is required",
});

const egyptPhoneRegex = /^01[0125][0-9]{8}$/;

class AuthValidation {
  signup = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: emailSchema,
    phoneNumber: Joi.string().pattern(egyptPhoneRegex).optional(),
    password: passwordSchema,
    confirmPassword: Joi.any().valid(Joi.ref("password")).required().messages({
      "any.only": "Confirm password must match password",
      "any.required": "Confirm password is required",
    }),
    role: Joi.string().valid("ADMIN", "MEMBER").optional(),
  });

  signin = Joi.object({
    identifier: Joi.string().required().messages({
      "string.empty": "Email or phone number is required",
      "any.required": "Email or phone number is required",
    }),
    password: passwordSchema,
  });

  changePassword = Joi.object({
    password: passwordSchema,
    newPassword: Joi.string().min(6).max(128).required().invalid(Joi.ref("password")).messages({
      "any.invalid": "New password must be different from current password",
    }),
  });

  forgetPassword = Joi.object({
    email: emailSchema,
  });

  verifyResetCode = Joi.object({
    code: Joi.string().length(6).pattern(/^\d{6}$/).required().messages({
      "string.length": "Code must be 6 digits",
      "string.pattern.base": "Code must be numeric",
      "any.required": "Code is required",
    }),
  });

  resetPassword = Joi.object({
    email: emailSchema,
    newPassword: passwordSchema,
    confirmPassword: Joi.any().valid(Joi.ref("newPassword")).required().messages({
      "any.only": "Confirm password must match new password",
      "any.required": "Confirm password is required",
    }),
  });
}

export const authValidation = new AuthValidation();
