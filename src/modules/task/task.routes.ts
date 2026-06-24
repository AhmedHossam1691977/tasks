import { Router } from "express";
import { auth } from "../auth/auth.controller.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { taskController } from "./task.controller.js";
import { taskValidation } from "./task.validation.js";

const taskRouter = Router();

taskRouter.post(
  "/",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(taskValidation.createTask),
  taskController.createTask.bind(taskController)
);

taskRouter.get(
  "/project/:projectId",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(taskValidation.taskByProject),
  taskController.getTasksByProject.bind(taskController)
);

taskRouter.get(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(taskValidation.taskIdParam),
  taskController.getSingleTask.bind(taskController)
);

taskRouter.patch(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(taskValidation.updateTask),
  taskController.updateTask.bind(taskController)
);

taskRouter.delete(
  "/:id",
  auth.protectedRoutes,
  auth.allowedTo("ADMIN", "MEMBER"),
  validationMiddleware.validate(taskValidation.taskIdParam),
  taskController.deleteTask.bind(taskController)
);

export default taskRouter;
