import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/utils";

const createSchema = z.object({
  productId: z.string(),
  targetQty: z.number().positive(),
  startDate: z.string(),
  dueDate: z.string(),
  priority: z.number().min(1).max(5).default(1),
  notes: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 20);
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status");

  const where: Record<string, unknown> = {};
  if (session.user.factoryId) where.factoryId = session.user.factoryId;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: "insensitive" } },
      { product: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.productionOrder.findMany({
      where,
      include: {
        product: { select: { name: true, sku: true } },
        batches: { select: { id: true, status: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.productionOrder.count({ where }),
  ]);

  return NextResponse.json({ orders, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = ["SUPER_ADMIN", "FACTORY_MANAGER", "PRODUCTION_SUPERVISOR"];
  if (!allowed.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    const order = await prisma.productionOrder.create({
      data: {
        orderNumber: generateOrderNumber("PO"),
        productId: data.productId,
        factoryId: session.user.factoryId!,
        targetQty: data.targetQty,
        startDate: new Date(data.startDate),
        dueDate: new Date(data.dueDate),
        priority: data.priority,
        notes: data.notes,
      },
      include: { product: { select: { name: true } } },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CREATE",
        entity: "ProductionOrder",
        entityId: order.id,
        newValues: data,
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
