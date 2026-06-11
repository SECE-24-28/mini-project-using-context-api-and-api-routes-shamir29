import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  materialId: z.string(),
  quantity: z.number().min(0),
  minStock: z.number().min(0).default(0),
  maxStock: z.number().optional(),
  location: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 20);
  const search = searchParams.get("search") ?? "";
  const lowStock = searchParams.get("lowStock") === "true";

  const factoryId = session.user.factoryId;
  const where: Record<string, unknown> = factoryId ? { factoryId } : {};

  if (lowStock) {
    where.quantity = { lte: prisma.inventory.fields.minStock };
  }
  if (search) {
    where.material = { name: { contains: search, mode: "insensitive" } };
  }

  const [items, total] = await Promise.all([
    prisma.inventory.findMany({
      where,
      include: { material: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { material: { name: "asc" } },
    }),
    prisma.inventory.count({ where }),
  ]);

  return NextResponse.json({ items, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = ["SUPER_ADMIN", "FACTORY_MANAGER", "INVENTORY_MANAGER"];
  if (!allowed.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = updateSchema.parse(body);
    const factoryId = session.user.factoryId!;

    const item = await prisma.inventory.upsert({
      where: { materialId_factoryId: { materialId: data.materialId, factoryId } },
      update: {
        quantity: data.quantity,
        minStock: data.minStock,
        maxStock: data.maxStock,
        location: data.location,
      },
      create: {
        materialId: data.materialId,
        factoryId,
        quantity: data.quantity,
        minStock: data.minStock,
        maxStock: data.maxStock,
        location: data.location,
      },
      include: { material: true },
    });

    // Create low-stock notification if needed
    if (item.quantity <= item.minStock) {
      const users = await prisma.user.findMany({
        where: { factoryId, role: { in: ["FACTORY_MANAGER", "INVENTORY_MANAGER"] } },
        select: { id: true },
      });

      await prisma.notification.createMany({
        data: users.map((u) => ({
          userId: u.id,
          factoryId,
          type: "LOW_STOCK" as const,
          title: "Low Stock Alert",
          message: `${item.material.name} is below minimum stock level (${item.quantity} ${item.material.unit} remaining).`,
          link: "/dashboard/inventory",
        })),
        skipDuplicates: true,
      });
    }

    return NextResponse.json(item, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
