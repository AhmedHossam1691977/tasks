import Joi from "joi";

const projectStatus = ["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "CANCELLED"];

class ProjectValidation {
  createProject = Joi.object({
    title: Joi.string().min(2).max(200).required(),
    description: Joi.string().max(2000).allow("", null).optional(),
    status: Joi.string()
      .valid(...projectStatus)
      .optional(),
  });

  updateProject = Joi.object({
    id: Joi.string().required(),
    title: Joi.string().min(2).max(200).optional(),
    description: Joi.string().max(2000).allow("", null).optional(),
    status: Joi.string()
      .valid(...projectStatus)
      .optional(),
  }).or("title", "description", "status");

  projectIdParam = Joi.object({
    id: Joi.string().required(),
  });

  listProjects = Joi.object({
    page: Joi.number().integer().min(1).optional(),
    limit: Joi.number().integer().min(1).max(100).optional(),
  });
}

export const projectValidation = new ProjectValidation();
