import express from "express";
import cors from "cors";

const app = express();

import authRoutes from "./routes/authRoutes.js";
import { errorMiddleware } from "./middlewares/errorMiddleware.js";
import ticketRoutes from "./routes/ticketRoutes.js";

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
app.use("/api/tickets", ticketRoutes);

app.use(errorMiddleware);
export default app;
