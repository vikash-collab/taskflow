const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/dashboard — summary stats
router.get("/", authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === "ADMIN";
    const now = new Date();

    const projectFilter = isAdmin
      ? {}
      : {
          OR: [
            { ownerId: userId },
            { members: { some: { userId } } },
          ],
        };

    const taskFilter = isAdmin
      ? {}
      : {
          project: {
            OR: [{ ownerId: userId }, { members: { some: { userId } } }],
          },
        };

    // Parallel queries
    const [
      totalProjects,
      totalTasks,
      tasksByStatus,
      overdueTasks,
      myTasks,
      recentTasks,
      projectsWithCounts,
      totalUsers,
    ] = await Promise.all([
      prisma.project.count({ where: projectFilter }),
      prisma.task.count({ where: taskFilter }),
      prisma.task.groupBy({
        by: ["status"],
        where: taskFilter,
        _count: { status: true },
      }),
      prisma.task.count({
        where: {
          ...taskFilter,
          dueDate: { lt: now },
          status: { not: "DONE" },
        },
      }),
      prisma.task.findMany({
        where: { assigneeId: userId, status: { not: "DONE" } },
        include: {
          project: { select: { id: true, name: true } },
        },
        orderBy: { dueDate: "asc" },
        take: 5,
      }),
      prisma.task.findMany({
        where: taskFilter,
        include: {
          project: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 8,
      }),
      prisma.project.findMany({
        where: projectFilter,
        include: {
          _count: { select: { tasks: true, members: true } },
          tasks: {
            where: { status: "DONE" },
            select: { id: true },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
      isAdmin ? prisma.user.count() : Promise.resolve(null),
    ]);

    const statusMap = {};
    tasksByStatus.forEach((s) => {
      statusMap[s.status] = s._count.status;
    });

    const projectStats = projectsWithCounts.map((p) => ({
      id: p.id,
      name: p.name,
      totalTasks: p._count.tasks,
      completedTasks: p.tasks.length,
      members: p._count.members,
      progress:
        p._count.tasks > 0
          ? Math.round((p.tasks.length / p._count.tasks) * 100)
          : 0,
    }));

    res.json({
      summary: {
        totalProjects,
        totalTasks,
        overdueTasks,
        completedTasks: statusMap["DONE"] || 0,
        inProgressTasks: statusMap["IN_PROGRESS"] || 0,
        todoTasks: statusMap["TODO"] || 0,
        inReviewTasks: statusMap["IN_REVIEW"] || 0,
        ...(isAdmin && { totalUsers }),
      },
      tasksByStatus: statusMap,
      myTasks,
      recentActivity: recentTasks,
      projectStats,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load dashboard" });
  }
});

module.exports = router;
