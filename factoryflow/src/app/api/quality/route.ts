import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  batchId: z.string(),
  productId: z.string(),
  result: z.enum(["PASSED", "FAILED", "CONDITIONAL"]),
  score: z.number().min(0).max(100).optional(),
  passedQty: z.number().min(0).default(0),
  failedQty: z.number().min(0).default(0),
  notes: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 20);
  const result = searchParams.get("result");
  const batchId = searchParams.get("batchId");

  const where: Record<string, unknown> = {};
  if (result) where.result = result;
  if (batchId) where.batchId = batchId;

  const [inspections, total] = await Promise.all([
    prisma.qualityInspection.findMany({
      where,
      include: {
        product: { select: { name: true, sku: true } },
        batch: { select: { batchNumber: true } },
        defects: { select: { id: true, severity: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { inspectedAt: "desc" },
    }),
    prisma.qualityInspection.count({ where }),
  ]);

  return NextResponse.json({ inspections, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = ["SUPER_ADMIN", "FACTORY_MANAGER", "QUALITY_INSPECTOR"];
  if (!allowed.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    const inspection = await prisma.qualityInspection.create({
      data: {
        ...data,
        inspectorId: session.user.id,
      },
      include: {
        product: { select: { name: true } },
        batch: { select: { batchNumber: true } },
      },
    });

    // Notify on failure
    if (data.result === "FAILED") {
      const factoryId = session.user.factoryId;
      if (factoryId) {
        const managers = await prisma.user.findMany({
          where: { factoryId, role: { in: ["FACTORY_MANAGER", "PRODUCTION_SUPERVISOR"] } },
          select: { id: true },
        });

        await prisma.notification.createMany({
          data: managers.map((u) => ({
            userId: u.id,
            factoryId,
            type: "QUALITY_FAILURE" as const,
            title: "Quality Inspection Failed",
            message: `Batch ${inspection.batch.batchNumber} failed quality inspection. ${data.failedQty} units rejected.`,
            link: "/dashboard/quality",
          })),
          skipDuplicates: true,
        });
      }
    }

    return NextResponse.json(inspection, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
