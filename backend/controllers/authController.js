import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

// @desc    Register a new customer account
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    // Security: public registration always creates a "customer" account.
    // Never trust a role sent from the client request body.
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "customer",
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      message: "Account registered successfully",
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Authenticate user and get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user._id, user.role);

    res.status(200).json({
      message: "Login successful",
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get currently logged-in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  res.status(200).json({ user: formatUser(req.user) });
};

// @desc    Log out user (client discards JWT)
// @route   POST /api/auth/logout
// @access  Private
export const logoutUser = async (req, res) => {
  res.status(200).json({ message: "Logged out successfully. Remove the token on the client." });
};

// @desc    List support agents/admins for ticket assignment
// @route   GET /api/auth/agents
// @access  Private (agent, admin)
export const getAgents = async (req, res, next) => {
  try {
    const agents = await User.find({ role: { $in: ["agent", "admin"] } })
      .select("name email role")
      .sort({ name: 1 });

    res.status(200).json(agents);
  } catch (err) {
    next(err);
  }
};
