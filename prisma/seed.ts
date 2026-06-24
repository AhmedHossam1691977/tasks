import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set.");
}

const adapter = new PrismaPg(
  new Pool({
    connectionString,
  })
);

const prisma = new PrismaClient({ adapter });

async function main() {
  const defaultPassword = await bcrypt.hash("12345678", 8);

  const usersInput = [
    {
      name: "System Admin",
      email: "admin@electropi.com",
      phoneNumber: "01000000001",
      role: "ADMIN" as const,
      uniqueCode: "ADM-001",
    },
    {
      name: "Ahmed Member",
      email: "ahmed.member@electropi.com",
      phoneNumber: "01000000002",
      role: "MEMBER" as const,
      uniqueCode: "MEM-001",
    },
    {
      name: "Sara Member",
      email: "sara.member@electropi.com",
      phoneNumber: "01000000003",
      role: "MEMBER" as const,
      uniqueCode: "MEM-002",
    },
  ];

  const seededUsers = [];

  for (const user of usersInput) {
    const created = await prisma.user.upsert({
      where: { email: user.email },
      create: {
        ...user,
        password: defaultPassword,
        isActive: true,
      },
      update: {
        name: user.name,
        phoneNumber: user.phoneNumber,
        role: user.role,
        uniqueCode: user.uniqueCode,
        isActive: true,
        password: defaultPassword,
      },
    });
    seededUsers.push(created);
  }

  const seededUserIds = seededUsers.map((u) => u.id);

  await prisma.task.deleteMany({
    where: {
      project: {
        ownerId: { in: seededUserIds },
      },
    },
  });

  await prisma.project.deleteMany({
    where: {
      ownerId: { in: seededUserIds },
    },
  });

  const admin = seededUsers.find((u) => u.email === "admin@electropi.com")!;
  const ahmed = seededUsers.find((u) => u.email === "ahmed.member@electropi.com")!;
  const sara = seededUsers.find((u) => u.email === "sara.member@electropi.com")!;

  const adminProject = await prisma.project.create({
    data: {
      title: "Admin Platform Oversight",
      description: "Monitor platform usage and approvals",
      status: "ACTIVE",
      ownerId: admin.id,
      tasks: {
        create: [
          {
            title: "Review weekly reports",
            description: "Check KPIs and user activity reports",
            status: "IN_PROGRESS",
            priority: "HIGH",
          },
          {
            title: "Approve pending users",
            description: "Validate and approve new member accounts",
            status: "PENDING",
            priority: "MEDIUM",
          },
        ],
      },
    },
  });

  const ahmedProject = await prisma.project.create({
    data: {
      title: "Ahmed Project Alpha",
      description: "Main delivery project for Ahmed",
      status: "ACTIVE",
      ownerId: ahmed.id,
      tasks: {
        create: [
          {
            title: "Design API contracts",
            description: "Finalize request/response contracts",
            status: "DONE",
            priority: "HIGH",
          },
          {
            title: "Implement task filters",
            description: "Filter tasks by status and priority",
            status: "IN_PROGRESS",
            priority: "MEDIUM",
          },
        ],
      },
    },
  });

  const saraProject = await prisma.project.create({
    data: {
      title: "Sara Project Beta",
      description: "Internal improvements and cleanup",
      status: "PLANNING",
      ownerId: sara.id,
      tasks: {
        create: [
          {
            title: "Write API tests",
            description: "Add tests for auth and task flows",
            status: "PENDING",
            priority: "HIGH",
          },
          {
            title: "Document endpoints",
            description: "Prepare Swagger and Postman docs",
            status: "IN_PROGRESS",
            priority: "LOW",
          },
        ],
      },
    },
  });

  console.log("Seed completed successfully.");
  console.log("Users:", seededUsers.map((u) => ({ email: u.email, role: u.role })));
  console.log("Projects:", [adminProject.title, ahmedProject.title, saraProject.title]);
  console.log("Default password for seeded users: 12345678");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
