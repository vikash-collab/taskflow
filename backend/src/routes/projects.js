const express = require("express");
const { body, validationResult } = require("express-validator");
const { PrismaClient } = require("@prisma/client");
const { authenticate, requireProjectAdmin } = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/projects — list projects user belongs to
router.get("/", authenticate, async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id } } },
        ],
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true, role: true } } },
        },
        _count: { select: { tasks: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

// POST /api/projects — create project
router.post(
  "/",
  authenticate,
  [
    body("name").trim().notEmpty().withMessage("Project name is required"),
    body("description").optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description } = req.body;
    try {
      const project = await prisma.project.create({
        data: {
          name,
          description,
          ownerId: req.user.id,
          members: {
            create: { userId: req.user.id, role: "ADMIN" },
          },
        },
        include: {
          owner: { select: { id: true, name: true, email: true } },
          members: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          _count: { select: { tasks: true } },
        },
      });
      res.status(201).json({ project });
    } catch (err) {
      res.status(500).json({ error: "Failed to create project" });
    }
  }
);

// GET /api/projects/:id
router.get("/:id", authenticate, async (req, res) => {
  try {
    const project = await prisma.project.findFirst({
      where: {
        id: req.params.id,
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id } } },
          ...(req.user.role === "ADMIN" ? [{}] : []),
        ],
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, email: true } },
            creator: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!project) return res.status(404).json({ error: "Project not found" });
    res.json({ project });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch project" });
  }
});

// PUT /api/projects/:id
router.put(
  "/:id",
  authenticate,
  requireProjectAdmin,
  [
    body("name").optional().trim().notEmpty(),
    body("description").optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description } = req.body;
    try {
      const project = await prisma.project.update({
        where: { id: req.params.id },
        data: { ...(name && { name }), ...(description !== undefined && { description }) },
        include: {
          owner: { select: { id: true, name: true, email: true } },
          members: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          _count: { select: { tasks: true } },
        },
      });
      res.json({ project });
    } catch (err) {
      res.status(500).json({ error: "Failed to update project" });
    }
  }
);

// DELETE /api/projects/:id
router.delete("/:id", authenticate, requireProjectAdmin, async (req, res) => {
  try {
    // Only owner or global admin can delete
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (project.ownerId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({ error: "Only project owner can delete" });
    }
    await prisma.project.delete({ where: { id: req.params.id } });
    res.json({ message: "Project deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete project" });
  }
});

// POST /api/projects/:id/members — add member
router.post(
  "/:id/members",
  authenticate,
  requireProjectAdmin,
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
    body("role").optional().isIn(["ADMIN", "MEMBER"]),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, role = "MEMBER" } = req.body;
    try {
      const userToAdd = await prisma.user.findUnique({ where: { email } });
      if (!userToAdd) {
        return res.status(404).json({ error: "User not found with this email" });
      }

      const existing = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: req.params.id, userId: userToAdd.id } },
      });

      if (existing) {
        return res.status(409).json({ error: "User is already a member" });
      }

      const member = await prisma.projectMember.create({
        data: { projectId: req.params.id, userId: userToAdd.id, role },
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
      });

      res.status(201).json({ member });
    } catch (err) {
      res.status(500).json({ error: "Failed to add member" });
    }
  }
);

// DELETE /api/projects/:id/members/:userId
router.delete(
  "/:id/members/:userId",
  authenticate,
  requireProjectAdmin,
  async (req, res) => {
    try {
      const project = await prisma.project.findUnique({ where: { id: req.params.id } });
      if (project.ownerId === req.params.userId) {
        return res.status(400).json({ error: "Cannot remove project owner" });
      }

      await prisma.projectMember.delete({
        where: {
          projectId_userId: {
            projectId: req.params.id,
            userId: req.params.userId,
          },
        },
      });
      res.json({ message: "Member removed successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to remove member" });
    }
  }
);

// PATCH /api/projects/:id/members/:userId/role
router.patch(
  "/:id/members/:userId/role",
  authenticate,
  requireProjectAdmin,
  [body("role").isIn(["ADMIN", "MEMBER"]).withMessage("Role must be ADMIN or MEMBER")],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
      const member = await prisma.projectMember.update({
        where: {
          projectId_userId: {
            projectId: req.params.id,
            userId: req.params.userId,
          },
        },
        data: { role: req.body.role },
        include: { user: { select: { id: true, name: true, email: true } } },
      });
      res.json({ member });
    } catch (err) {
      res.status(500).json({ error: "Failed to update member role" });
    }
  }
);

module.exports = router;
