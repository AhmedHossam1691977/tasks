import { Router } from "express";
import { auth } from "./auth.controller.js";
import { authValidation } from "./auth.validation.js";
import { validationMiddleware } from "../../middleware/validation.js";

const authRouter = Router();

authRouter.post(
  "/signup",
  validationMiddleware.validate(authValidation.signup),
  auth.signup.bind(auth)
);

authRouter.post(
  "/signin",
  validationMiddleware.validate(authValidation.signin),
  auth.signin.bind(auth)
);

authRouter.patch(
  "/change-password",
  auth.protectedRoutes.bind(auth),
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(authValidation.changePassword),
  auth.changePassword.bind(auth)
);

authRouter.post(
  "/forget-password",
  validationMiddleware.validate(authValidation.forgetPassword),
  auth.forgetPassword.bind(auth)
);

authRouter.post(
  "/verify-reset-code",
  validationMiddleware.validate(authValidation.verifyResetCode),
  auth.verifyResetCode.bind(auth)
);

authRouter.patch(
  "/reset-password",
  validationMiddleware.validate(authValidation.resetPassword),
  auth.resetPassword.bind(auth)
);

authRouter.post(
  "/logout",
  auth.protectedRoutes.bind(auth),
  auth.allowedTo("ADMIN", "MEMBER"),
  auth.logout.bind(auth)
);

export default authRouter;
