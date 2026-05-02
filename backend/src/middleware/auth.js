const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "ADMIN") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

const requireProjectAdmin = async (req, res, next) => {
  try {
    const { id: projectId } = req.params;
    const userId = req.user.id;

    // Global admins can do anything
    if (req.user.role === "ADMIN") return next();

    // Check if user is project admin or project owner
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: { where: { userId } },
      },
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const isOwner = project.ownerId === userId;
    const isProjectAdmin =
      project.members[0]?.role === "ADMIN";

    if (!isOwner && !isProjectAdmin) {
      return res
        .status(403)
        .json({ error: "Project admin access required" });
    }

    req.project = project;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate, requireAdmin, requireProjectAdmin };
