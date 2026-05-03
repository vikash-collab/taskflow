const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/users — list all users (admin only or for member lookup)
router.get("/", authenticate, async (req, res) => {
  try {
    const { search } = req.query;
    // If no search provided, restrict listing to global admins
    if (!search && req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "Admin access required to list all users" });
    }
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};

    const users = await prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { name: "asc" },
    });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// PATCH /api/users/:id/role — change user role (admin only)
router.patch("/:id/role", authenticate, requireAdmin, async (req, res) => {
  const { role } = req.body;
  if (!["ADMIN", "MEMBER"].includes(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: "Failed to update role" });
  }
});

module.exports = router;
