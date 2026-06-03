import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { createPost, deletePost, getPosts, likePost, updatePost } from "../controllers/postController.js";
import {
  createComment,
  deleteComment,
  getComments,
  replyToComment,
  updateComment,
} from "../controllers/commentController.js";

const router = Router();

// Posts
router.get("/posts", requireAuth, getPosts);
router.post("/posts", requireAuth, createPost);
router.put("/posts/:id", requireAuth, updatePost);
router.delete("/posts/:id", requireAuth, deletePost);
router.post("/posts/:id/like", requireAuth, likePost);

// Comments
router.get("/posts/:postId/comments", requireAuth, getComments);
router.post("/posts/:postId/comments", requireAuth, createComment);
router.put("/comments/:id", requireAuth, updateComment);
router.delete("/comments/:id", requireAuth, deleteComment);
router.post("/comments/:id/replies", requireAuth, replyToComment);

export default router;
