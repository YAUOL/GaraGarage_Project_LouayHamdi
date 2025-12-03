import express from "express";
import {
  mechanicLogin,
  getAllTasks,
  changestatusToCompleted,
  getDescription,
  getMechanicStats,
} from "../controllers/mechanicController.js";
import { authenticateMechanic } from "../middleware/mechanicAuth.js";


const mechanicRouter = express.Router();

mechanicRouter.post("/login", mechanicLogin);

mechanicRouter.get("/stats", authenticateMechanic, getMechanicStats);
mechanicRouter.get("/tasks", authenticateMechanic, getAllTasks);
mechanicRouter.patch(
  "/changeStatus",
  authenticateMechanic,
  changestatusToCompleted
);
mechanicRouter.get(
  "/description/:reservationId",
  authenticateMechanic,
  getDescription
);

export default mechanicRouter;
