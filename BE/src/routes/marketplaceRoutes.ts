import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getAllProducts,
  updateProduct,
} from "../controllers/productController.js";
import {
  cancelRequest,
  createRequest,
  getRequests,
  updateRequestStatus,
} from "../controllers/requestController.js";
import { requireAdmin, requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

// Products
router.get("/products", getAllProducts);
router.post("/products", requireAdmin, createProduct);
router.put("/products/:id", requireAdmin, updateProduct);
router.delete("/products/:id", requireAdmin, deleteProduct);

// Purchase requests
router.get("/requests", requireAuth, getRequests);
router.post("/requests", requireAuth, createRequest);
router.put("/requests/:id/status", requireAdmin, updateRequestStatus);
router.patch("/requests/:id/cancel", requireAuth, cancelRequest);

export default router;
