import authRouter from "./auth/auth.routes.js";
import userRouter from "./user/user.routes.js";
import projectRouter from "./project/project.routes.js";
import taskRouter from "./task/task.routes.js";

export default function bootstrap(app: any) {
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/users", userRouter);
  app.use("/api/v1/projects", projectRouter);
  app.use("/api/v1/tasks", taskRouter);
}