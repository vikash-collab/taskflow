const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  const adminPassword = await bcrypt.hash("admin123", 12);
  const memberPassword = await bcrypt.hash("member123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@taskflow.com" },
    update: {},
    create: { name: "Admin User", email: "admin@taskflow.com", password: adminPassword, role: "ADMIN" },
  });

  const member1 = await prisma.user.upsert({
    where: { email: "alice@taskflow.com" },
    update: {},
    create: { name: "Alice Chen", email: "alice@taskflow.com", password: memberPassword, role: "MEMBER" },
  });

  const member2 = await prisma.user.upsert({
    where: { email: "bob@taskflow.com" },
    update: {},
    create: { name: "Bob Kumar", email: "bob@taskflow.com", password: memberPassword, role: "MEMBER" },
  });

  const project = await prisma.project.upsert({
    where: { id: "seed-project-1" },
    update: {},
    create: {
      id: "seed-project-1",
      name: "Website Redesign",
      description: "Full redesign of the company website with new branding",
      ownerId: admin.id,
      members: {
        create: [
          { userId: admin.id, role: "ADMIN" },
          { userId: member1.id, role: "MEMBER" },
          { userId: member2.id, role: "MEMBER" },
        ],
      },
    },
  });

  const tasks = [
    { title: "Design system setup", status: "DONE", priority: "HIGH", assigneeId: member1.id },
    { title: "Homepage wireframes", status: "DONE", priority: "HIGH", assigneeId: member1.id },
    { title: "Navigation component", status: "IN_REVIEW", priority: "MEDIUM", assigneeId: member2.id },
    { title: "Hero section", status: "IN_PROGRESS", priority: "HIGH", assigneeId: member1.id },
    { title: "About page", status: "TODO", priority: "MEDIUM", assigneeId: member2.id },
    { title: "Contact form", status: "TODO", priority: "LOW", assigneeId: null },
  ];

  for (const task of tasks) {
    await prisma.task.create({
      data: { ...task, projectId: project.id, creatorId: admin.id },
    });
  }

  console.log("✅ Seed complete!");
  console.log("Admin: admin@taskflow.com / admin123");
  console.log("Member: alice@taskflow.com / member123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
