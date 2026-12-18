import express from "express";

import { authMiddleware } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorizeMiddleware.js";
import { validate } from "../middlewares/validateMiddleware.js";

import {
  getCategories,
  createCategory,
} from "../controllers/categoryController.js";

import { createCategorySchema } from "../schemas/category.schema.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getCategories);

router.post(
  "/",
  authorize("ADMIN"),
  validate(createCategorySchema),
  createCategory,
);

export default router;
