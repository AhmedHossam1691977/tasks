import { Router } from "express";
import { auth } from "../auth/auth.controller.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { userController } from "./user.controller.js";
import { userValidation } from "./user.validation.js";
const userRoute = Router();

userRoute.post(
  "/",
  auth.protectedRoutes,
  auth.allowedTo("MEMBER", "ADMIN"),
  validationMiddleware.validate(userValidation.createUser),
  userController.createUser
);

userRoute.get(
  "/",
  auth.protectedRoutes,
  auth.allowedTo("MEMBER", "ADMIN"),
  validationMiddleware.validate(userValidation.listUsersQuery),
  userController.getAllUsers
);

userRoute.get(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("MEMBER", "ADMIN"),
  validationMiddleware.validate(userValidation.getUserById),
  userController.getSingleUser
);

userRoute.post(
  "/:id/resetPassword",
  auth.protectedRoutes,
  auth.allowedTo("MEMBER", "ADMIN"),
  validationMiddleware.validate(userValidation.getUserById),
  userController.resetPassword
);

userRoute.patch(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("MEMBER", "ADMIN"),
  validationMiddleware.validate(userValidation.updateUser),
  userController.updateUserById
);

userRoute.delete(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("MEMBER", "ADMIN"),
  validationMiddleware.validate(userValidation.getUserById),
  userController.deleteUser
);

export default userRoute;
