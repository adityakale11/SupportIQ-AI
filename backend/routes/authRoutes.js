import express from "express";
import {
  registerUser,
  loginUser,
  getMe,
  logoutUser,
  getAgents,
} from "../controllers/authController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getMe);
router.post("/logout", protect, logoutUser);
router.get("/agents", protect, authorizeRoles("agent", "admin"), getAgents);

export default router;
