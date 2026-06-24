import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import protectedRoutes from "./routes/protectedRoutes.js";
import tutorialRoutes from "./routes/tutorialRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import badgeRoutes from "./routes/badgeRoutes.js";
import blogRoutes from "./routes/blogRoutes.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";
import communityRoutes from "./routes/communityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { healthCheck } from "./controllers/healthController.js";
import { ensureAdminUser } from "./seed/adminSeeder.js";

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.get("/", healthCheck);

app.use("/auth", authRoutes);
app.use("/api", protectedRoutes);
app.use("/api/tutorials", tutorialRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/badges", badgeRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/community", communityRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    await ensureAdminUser();
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

start();
