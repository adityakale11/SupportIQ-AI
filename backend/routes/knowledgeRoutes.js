import express from "express";
import {
  uploadDocument,
  listDocuments,
  deleteDocument,
  askKnowledgeBase,
} from "../controllers/knowledgeController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/documents", listDocuments);
router.post(
  "/documents",
  authorizeRoles("agent", "admin"),
  upload.single("file"),
  uploadDocument
);
router.delete("/documents/:id", authorizeRoles("agent", "admin"), deleteDocument);

router.post("/ask", askKnowledgeBase);

export default router;
