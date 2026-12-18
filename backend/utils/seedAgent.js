import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import User from "../models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const AGENT_NAME = process.env.SEED_AGENT_NAME || "SupportIQ Agent";
const AGENT_EMAIL = (process.env.SEED_AGENT_EMAIL || "agent@supportiq.ai").toLowerCase();
const AGENT_PASSWORD = process.env.SEED_AGENT_PASSWORD || "Agent@123";

async function seedAgent() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in backend/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);

  let agent = await User.findOne({ email: AGENT_EMAIL });

  if (agent) {
    agent.role = "agent";
    agent.password = AGENT_PASSWORD;
    await agent.save();
    console.log(`Updated existing user to agent: ${agent.email} (role: ${agent.role})`);
  } else {
    agent = await User.create({
      name: AGENT_NAME,
      email: AGENT_EMAIL,
      password: AGENT_PASSWORD,
      role: "agent",
    });
    console.log(`Created new agent user: ${agent.email} (role: ${agent.role})`);
  }

  await mongoose.disconnect();
}

seedAgent().catch((err) => {
  console.error("Failed to seed agent:", err.message);
  process.exit(1);
});
