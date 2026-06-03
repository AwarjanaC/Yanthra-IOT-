import { Router } from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import { requireAdmin, requireAuth } from "../middleware/authMiddleware.js";
import { HttpError } from "../utils/httpError.js";

const docsDir = path.join(process.cwd(), "..", "FE", "public", "docs");
if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });

const imagesDir = path.join(process.cwd(), "..", "FE", "public", "images");
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

function makeStorage(dir: string) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/\s+/g, "_");
      cb(null, `${Date.now()}-${safe}`);
    },
  });
}

const upload = multer({
  storage: makeStorage(docsDir),
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("Only PDF files are allowed"));
  },
  limits: { fileSize: 10 * 1024 * 1024 },
});

const uploadImage = multer({
  storage: makeStorage(imagesDir),
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed"));
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = Router();

router.post(
  "/",
  requireAdmin,
  upload.single("file"),
  (req, res) => {
    const file = (req as typeof req & { file?: Express.Multer.File }).file;
    if (!file) throw new HttpError(400, "No file uploaded");
    res.json({
      name: file.originalname,
      url: `/docs/${file.filename}`,
      mimeType: file.mimetype,
      size: file.size,
    });
  },
);

router.post(
  "/image",
  requireAuth,
  uploadImage.single("file"),
  (req, res) => {
    const file = (req as typeof req & { file?: Express.Multer.File }).file;
    if (!file) throw new HttpError(400, "No file uploaded");
    res.json({
      url: `/images/${file.filename}`,
      name: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    });
  },
);

export default router;
