import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bootstrap from "./src/modules/bootstrap.js";
import { db } from "./database/databaseConnection.js";
import { errorHandling } from "./src/middleware/globalErrorHandler.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
bootstrap(app);
app.use(errorHandling.handleError.bind(errorHandling))

app.get("/", (_req, res) => res.send("Hello World!"));

const startServer = async () => {
  try {
    await db.$connect();
    console.log("Database connected successfully (PostgreSQL + Prisma)");

    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to connect to database:", error);
    process.exit(1);
  }
};

startServer();