const express = require("express");
const { body, query, validationResult } = require("express-validator");
const { PrismaClient } = require("@prisma/client");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

// Helper: check if user is project member
const isProjectMember = async (projectId, userId, globalRole) => {
  if (globalRole === "ADMIN") return { isMember: true, memberRole: "ADMIN" };
  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  const isOwner = project?.ownerId === userId;
  return {
    isMember: !!member || isOwner,
    memberRole: member?.role || (isOwner ? "ADMIN" : null),
  };
};

// GET /api/tasks — list tasks (filter by project, status, assignee)
router.get("/", authenticate, async (req, res) => {
  try {
    const { projectId, status, priority, assigneeId, overdue } = req.query;

    const where = {
      project: {
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id } } },
        ],
      },
    };

    if (req.user.role === "ADMIN") delete where.project;
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;
    if (overdue === "true") {
      where.dueDate = { lt: new Date() };
      where.status = { not: "DONE" };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });

    res.json({ tasks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
});

// POST /api/tasks — create task
router.post(
  "/",
  authenticate,
  [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("projectId").notEmpty().withMessage("Project ID is required"),
    body("status").optional().isIn(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]),
    body("priority").optional().isIn(["LOW", "MEDIUM", "HIGH", "URGENT"]),
    body("dueDate").optional().isISO8601().toDate(),
    body("assigneeId").optional(),
    body("description").optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, projectId, status, priority, dueDate, assigneeId } = req.body;

    try {
      const { isMember } = await isProjectMember(projectId, req.user.id, req.user.role);
      if (!isMember) {
        return res.status(403).json({ error: "Not a member of this project" });
      }

      const task = await prisma.task.create({
        data: {
          title,
          description,
          projectId,
          status: status || "TODO",
          priority: priority || "MEDIUM",
          dueDate: dueDate || null,
          assigneeId: assigneeId || null,
          creatorId: req.user.id,
        },
        include: {
          project: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true, email: true } },
          creator: { select: { id: true, name: true, email: true } },
        },
      });

      res.status(201).json({ task });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to create task" });
    }
  }
);

// GET /api/tasks/:id
router.get("/:id", authenticate, async (req, res) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        project: {
          include: {
            members: { select: { userId: true, role: true } },
          },
        },
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });

    if (!task) return res.status(404).json({ error: "Task not found" });

    const { isMember } = await isProjectMember(task.projectId, req.user.id, req.user.role);
    if (!isMember) return res.status(403).json({ error: "Access denied" });

    res.json({ task });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch task" });
  }
});

// PUT /api/tasks/:id — update task
router.put(
  "/:id",
  authenticate,
  [
    body("title").optional().trim().notEmpty(),
    body("status").optional().isIn(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]),
    body("priority").optional().isIn(["LOW", "MEDIUM", "HIGH", "URGENT"]),
    body("dueDate").optional({ nullable: true }).isISO8601().toDate(),
    body("assigneeId").optional({ nullable: true }),
    body("description").optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const existingTask = await prisma.task.findUnique({ where: { id: req.params.id } });
      if (!existingTask) return res.status(404).json({ error: "Task not found" });

        const { isMember, memberRole } = await isProjectMember(
          existingTask.projectId,
          req.user.id,
          req.user.role
        );
        if (!isMember) return res.status(403).json({ error: "Access denied" });

      const { title, description, status, priority, dueDate, assigneeId } = req.body;

      // If assigneeId is being changed, only allow task creator, project admin, or global admin
      const newAssigneeId = req.body.assigneeId;
      if (newAssigneeId !== undefined && newAssigneeId !== existingTask.assigneeId) {
        const canAssign =
          req.user.id === existingTask.creatorId ||
          memberRole === "ADMIN" ||
          req.user.role === "ADMIN";
        if (!canAssign) {
          return res.status(403).json({ error: "Only task creator or project admin can assign tasks" });
        }

        // ensure assignee is a member of the project (or null)
        if (newAssigneeId) {
          const assigneeMember = await prisma.projectMember.findUnique({
            where: { projectId_userId: { projectId: existingTask.projectId, userId: newAssigneeId } },
          });
          const project = await prisma.project.findUnique({ where: { id: existingTask.projectId } });
          const isAssigneeOwner = project?.ownerId === newAssigneeId;
          if (!assigneeMember && !isAssigneeOwner) {
            return res.status(400).json({ error: "Assignee must be a member of the project" });
          }
        }
      }

      const task = await prisma.task.update({
        where: { id: req.params.id },
        data: {
          ...(title && { title }),
          ...(description !== undefined && { description }),
          ...(status && { status }),
          ...(priority && { priority }),
          ...(dueDate !== undefined && { dueDate: dueDate || null }),
          ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
        },
        include: {
          project: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true, email: true } },
          creator: { select: { id: true, name: true, email: true } },
        },
      });

      res.json({ task });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to update task" });
    }
  }
);

// GET /api/my-tasks — tasks assigned to or created by the current user (Kanban-friendly)
router.get("/my-tasks", authenticate, async (req, res) => {
  try {
    const { status, projectId, priority } = req.query;
    const where = {
      OR: [{ assigneeId: req.user.id }, { creatorId: req.user.id }],
    };
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (priority) where.priority = priority;

    const tasks = await prisma.task.findMany({
      where,
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });
    res.json({ tasks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch my tasks" });
  }
});

// GET /api/projects/:id/kanban — tasks grouped by status for a project
router.get("/project/:projectId/kanban", authenticate, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { isMember } = await isProjectMember(projectId, req.user.id, req.user.role);
    if (!isMember && req.user.role !== "ADMIN") return res.status(403).json({ error: "Access denied" });

    const tasks = await prisma.task.findMany({
      where: { projectId },
      include: { assignee: { select: { id: true, name: true } }, creator: { select: { id: true, name: true } } },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });

    const grouped = tasks.reduce((acc, t) => {
      (acc[t.status] = acc[t.status] || []).push(t);
      return acc;
    }, {});

    res.json({ kanban: grouped });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch kanban data" });
  }
});

// DELETE /api/tasks/:id
router.delete("/:id", authenticate, async (req, res) => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) return res.status(404).json({ error: "Task not found" });

    const { isMember, memberRole } = await isProjectMember(
      task.projectId,
      req.user.id,
      req.user.role
    );

    if (!isMember) return res.status(403).json({ error: "Access denied" });

    const canDelete =
      task.creatorId === req.user.id ||
      memberRole === "ADMIN" ||
      req.user.role === "ADMIN";

    if (!canDelete) {
      return res.status(403).json({ error: "Only task creator or admin can delete" });
    }

    await prisma.task.delete({ where: { id: req.params.id } });
    res.json({ message: "Task deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete task" });
  }
});

module.exports = router;
