import express from "express";
import cors from "cors";

const app = express();

import authRoutes from "./routes/authRoutes.js";

app.use(
  cors({
    origin: process.env.CLIENT_URL,
  }),
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HelpDesk API is running",
  });
});
app.use("/api/auth", authRoutes);

export default app;
