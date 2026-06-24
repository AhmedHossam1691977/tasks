import { Router } from "express";
import { auth } from "../auth/auth.controller.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { projectController } from "./project.controller.js";
import { projectValidation } from "./project.validation.js";

const projectRouter = Router();

projectRouter.post(
  "/",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(projectValidation.createProject),
  projectController.createProject.bind(projectController)
);

projectRouter.get(
  "/",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(projectValidation.listProjects),
  projectController.getProjects.bind(projectController)
);

projectRouter.get(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(projectValidation.projectIdParam),
  projectController.getSingleProject.bind(projectController)
);

projectRouter.patch(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(projectValidation.updateProject),
  projectController.updateProject.bind(projectController)
);

projectRouter.delete(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(projectValidation.projectIdParam),
  projectController.deleteProject.bind(projectController)
);

export default projectRouter;
