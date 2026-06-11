import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Factory
  const factory = await prisma.factory.upsert({
    where: { id: "factory-demo" },
    update: {},
    create: {
      id: "factory-demo",
      name: "Acme Manufacturing Co.",
      address: "123 Industrial Park",
      city: "Detroit",
      country: "USA",
      phone: "+1-555-0100",
      email: "ops@acme-mfg.com",
    },
  });

  // Departments
  const [prodDept, qaDept, invDept] = await Promise.all([
    prisma.department.upsert({
      where: { id: "dept-prod" },
      update: {},
      create: { id: "dept-prod", name: "Production", factoryId: factory.id },
    }),
    prisma.department.upsert({
      where: { id: "dept-qa" },
      update: {},
      create: { id: "dept-qa", name: "Quality Assurance", factoryId: factory.id },
    }),
    prisma.department.upsert({
      where: { id: "dept-inv" },
      update: {},
      create: { id: "dept-inv", name: "Inventory", factoryId: factory.id },
    }),
  ]);

  // Users
  const password = await bcrypt.hash("password123", 12);

  const usersData = [
    { id: "user-admin", email: "admin@factoryflow.com", name: "Super Admin", role: "SUPER_ADMIN" as const },
    { id: "user-manager", email: "manager@factoryflow.com", name: "Factory Manager", role: "FACTORY_MANAGER" as const },
    { id: "user-supervisor", email: "supervisor@factoryflow.com", name: "Prod. Supervisor", role: "PRODUCTION_SUPERVISOR" as const },
    { id: "user-inspector", email: "inspector@factoryflow.com", name: "Quality Inspector", role: "QUALITY_INSPECTOR" as const },
    { id: "user-inventory", email: "inventory@factoryflow.com", name: "Inventory Manager", role: "INVENTORY_MANAGER" as const },
    { id: "user-worker1", email: "worker1@factoryflow.com", name: "John Smith", role: "WORKER" as const },
  ];

  for (const u of usersData) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, password, factoryId: factory.id },
    });
  }

  // Workers
  const workerUsers = ["user-worker1"];
  for (let i = 0; i < workerUsers.length; i++) {
    await prisma.worker.upsert({
      where: { userId: workerUsers[i] },
      update: {},
      create: {
        userId: workerUsers[i],
        employeeId: `EMP-00${i + 1}`,
        departmentId: prodDept.id,
        position: "Machine Operator",
        skills: ["CNC Machining", "Quality Inspection"],
        hireDate: new Date("2022-01-15"),
        salary: 3500,
      },
    });
  }

  // Materials
  const materials = [
    { id: "mat-steel", name: "Steel Sheet", code: "STL-001", unit: "kg", unitCost: 2.5 },
    { id: "mat-aluminum", name: "Aluminum Bar", code: "ALU-001", unit: "kg", unitCost: 4.2 },
    { id: "mat-plastic", name: "ABS Plastic", code: "PLS-001", unit: "kg", unitCost: 1.8 },
    { id: "mat-rubber", name: "Rubber Seal", code: "RBR-001", unit: "pcs", unitCost: 0.5 },
  ];

  for (const m of materials) {
    await prisma.material.upsert({ where: { code: m.code }, update: {}, create: m });
  }

  // Inventory
  const inventoryData = [
    { materialId: "mat-steel", qty: 500, min: 100 },
    { materialId: "mat-aluminum", qty: 80, min: 100 }, // Low stock!
    { materialId: "mat-plastic", qty: 320, min: 50 },
    { materialId: "mat-rubber", qty: 15, min: 50 },   // Low stock!
  ];

  for (const inv of inventoryData) {
    await prisma.inventory.upsert({
      where: { materialId_factoryId: { materialId: inv.materialId, factoryId: factory.id } },
      update: {},
      create: { materialId: inv.materialId, factoryId: factory.id, quantity: inv.qty, minStock: inv.min },
    });
  }

  // Products
  const products = [
    { id: "prod-widget-a", name: "Widget Type A", sku: "WGT-A-001", category: "Widgets", unit: "pcs", price: 24.99 },
    { id: "prod-widget-b", name: "Widget Type B", sku: "WGT-B-001", category: "Widgets", unit: "pcs", price: 39.99 },
    { id: "prod-bracket", name: "Steel Bracket", sku: "BRK-001", category: "Brackets", unit: "pcs", price: 12.5 },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: { ...p, factoryId: factory.id },
    });
  }

  // Machines
  const machines = [
    { id: "mach-cnc1", name: "CNC Machine #1", code: "CNC-001", type: "CNC", status: "RUNNING" },
    { id: "mach-cnc2", name: "CNC Machine #2", code: "CNC-002", type: "CNC", status: "IDLE" },
    { id: "mach-press", name: "Hydraulic Press", code: "PRS-001", type: "Press", status: "MAINTENANCE" },
  ];

  for (const m of machines) {
    await prisma.machine.upsert({
      where: { code: m.code },
      update: {},
      create: { ...m, factoryId: factory.id },
    });
  }

  // Production Orders
  const orders = [
    {
      id: "po-001",
      orderNumber: "PO-2024-001",
      productId: "prod-widget-a",
      targetQty: 500,
      completedQty: 380,
      status: "IN_PROGRESS" as const,
      startDate: new Date("2024-01-10"),
      dueDate: new Date("2024-01-31"),
    },
    {
      id: "po-002",
      orderNumber: "PO-2024-002",
      productId: "prod-bracket",
      targetQty: 1000,
      completedQty: 1000,
      status: "COMPLETED" as const,
      startDate: new Date("2024-01-01"),
      dueDate: new Date("2024-01-20"),
    },
    {
      id: "po-003",
      orderNumber: "PO-2024-003",
      productId: "prod-widget-b",
      targetQty: 200,
      completedQty: 0,
      status: "PENDING" as const,
      startDate: new Date("2024-02-01"),
      dueDate: new Date("2024-02-28"),
    },
  ];

  for (const o of orders) {
    await prisma.productionOrder.upsert({
      where: { orderNumber: o.orderNumber },
      update: {},
      create: { ...o, factoryId: factory.id },
    });
  }

  // Batches
  const batch = await prisma.productionBatch.upsert({
    where: { batchNumber: "BATCH-2024-001" },
    update: {},
    create: {
      batchNumber: "BATCH-2024-001",
      productionOrderId: "po-001",
      quantity: 380,
      status: "COMPLETED",
      machineId: "mach-cnc1",
      startedAt: new Date("2024-01-10"),
      completedAt: new Date("2024-01-25"),
    },
  });

  // Quality Inspections
  await prisma.qualityInspection.upsert({
    where: { id: "insp-001" },
    update: {},
    create: {
      id: "insp-001",
      batchId: batch.id,
      productId: "prod-widget-a",
      result: "CONDITIONAL",
      score: 87.5,
      passedQty: 360,
      failedQty: 20,
      notes: "Minor surface defects on 20 units",
      inspectorId: "user-inspector",
    },
  });

  // Defects
  await prisma.defect.upsert({
    where: { id: "def-001" },
    update: {},
    create: {
      id: "def-001",
      batchId: batch.id,
      productId: "prod-widget-a",
      type: "Surface Scratch",
      severity: "LOW",
      description: "Minor scratches on surface finish",
      rootCause: "Conveyor belt misalignment",
      correctiveAction: "Realign conveyor belt",
      quantity: 15,
      estimatedCost: 75.0,
    },
  });

  await prisma.defect.upsert({
    where: { id: "def-002" },
    update: {},
    create: {
      id: "def-002",
      batchId: batch.id,
      productId: "prod-widget-a",
      type: "Dimensional Error",
      severity: "HIGH",
      description: "Out of tolerance dimensions on 5 units",
      rootCause: "Tool wear",
      correctiveAction: "Replace cutting tool",
      quantity: 5,
      estimatedCost: 250.0,
    },
  });

  // Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: "user-manager",
        factoryId: factory.id,
        type: "LOW_STOCK",
        title: "Low Stock Alert",
        message: "Aluminum Bar is below minimum stock level (80 kg remaining).",
        link: "/dashboard/inventory",
      },
      {
        userId: "user-manager",
        factoryId: factory.id,
        type: "QUALITY_FAILURE",
        title: "Quality Issue Detected",
        message: "Batch BATCH-2024-001 has 20 failed units. Inspection score: 87.5%",
        link: "/dashboard/quality",
      },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Seed complete!");
  console.log("\n📧 Demo accounts (password: password123):");
  console.log("   admin@factoryflow.com       → Super Admin");
  console.log("   manager@factoryflow.com     → Factory Manager");
  console.log("   supervisor@factoryflow.com  → Production Supervisor");
  console.log("   inspector@factoryflow.com   → Quality Inspector");
  console.log("   inventory@factoryflow.com   → Inventory Manager");
  console.log("   worker1@factoryflow.com     → Worker");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => await prisma.$disconnect());
