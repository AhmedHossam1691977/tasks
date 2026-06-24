import Joi from "joi";

const taskStatus = ["PENDING", "IN_PROGRESS", "DONE"];
const taskPriority = ["LOW", "MEDIUM", "HIGH", "URGENT"];

class TaskValidation {
  createTask = Joi.object({
    title: Joi.string().min(2).max(200).required(),
    description: Joi.string().max(2000).allow("", null).optional(),
    status: Joi.string()
      .valid(...taskStatus)
      .optional(),
    priority: Joi.string()
      .valid(...taskPriority)
      .optional(),
    dueDate: Joi.date().iso().optional(),
    projectId: Joi.string().required(),
  });

  updateTask = Joi.object({
    id: Joi.string().required(),
    title: Joi.string().min(2).max(200).optional(),
    description: Joi.string().max(2000).allow("", null).optional(),
    status: Joi.string()
      .valid(...taskStatus)
      .optional(),
    priority: Joi.string()
      .valid(...taskPriority)
      .optional(),
    dueDate: Joi.date().iso().allow(null).optional(),
  }).or("title", "description", "status", "priority", "dueDate");

  taskIdParam = Joi.object({
    id: Joi.string().required(),
  });

  taskByProject = Joi.object({
    projectId: Joi.string().required(),
    status: Joi.string()
      .valid(...taskStatus)
      .optional(),
    priority: Joi.string()
      .valid(...taskPriority)
      .optional(),
  });
}

export const taskValidation = new TaskValidation();
