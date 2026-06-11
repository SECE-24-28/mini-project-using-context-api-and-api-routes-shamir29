import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  batchId: z.string(),
  productId: z.string(),
  inspectionId: z.string().optional(),
  type: z.string().min(1),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  description: z.string().min(1),
  rootCause: z.string().optional(),
  correctiveAction: z.string().optional(),
  quantity: z.number().min(1).default(1),
  estimatedCost: z.number().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 20);
  const severity = searchParams.get("severity");
  const isResolved = searchParams.get("isResolved");
  const search = searchParams.get("search") ?? "";

  const where: Record<string, unknown> = {};
  if (severity) where.severity = severity;
  if (isResolved !== null) where.isResolved = isResolved === "true";
  if (search) {
    where.OR = [
      { type: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ];
  }

  const [defects, total] = await Promise.all([
    prisma.defect.findMany({
      where,
      include: {
        product: { select: { name: true, sku: true } },
        batch: { select: { batchNumber: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { reportedAt: "desc" },
    }),
    prisma.defect.count({ where }),
  ]);

  // Aggregate stats
  const stats = await prisma.defect.groupBy({
    by: ["severity"],
    _count: true,
    _sum: { estimatedCost: true },
    where: { isResolved: false },
  });

  return NextResponse.json({ defects, total, page, totalPages: Math.ceil(total / limit), stats });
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

    const defect = await prisma.defect.create({
      data,
      include: {
        product: { select: { name: true } },
        batch: { select: { batchNumber: true } },
      },
    });

    return NextResponse.json(defect, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
