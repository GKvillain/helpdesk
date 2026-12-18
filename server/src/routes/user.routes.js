import express from "express";

import { authMiddleware } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorizeMiddleware.js";

import {
  getUsers,
  deleteUser,
  updateUserRole,
} from "../controllers/userController.js";

const router = express.Router();

// All routes below require authentication
router.use(authMiddleware);

// Only ADMIN
router.get("/", authorize("ADMIN"), getUsers);

router.delete("/:id", authorize("ADMIN"), deleteUser);

router.patch("/:id/role", authorize("ADMIN"), updateUserRole);

export default router;
