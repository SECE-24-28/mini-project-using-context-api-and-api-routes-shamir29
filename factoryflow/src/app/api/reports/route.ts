import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { subDays, subMonths, startOfDay, endOfDay } from "date-fns";

const createSchema = z.object({
  type: z.enum(["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"]),
  title: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = ["SUPER_ADMIN", "FACTORY_MANAGER"];
  if (!allowed.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const factoryId = session.user.factoryId;
  const reports = await prisma.report.findMany({
    where: factoryId ? { factoryId } : {},
    include: { createdBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ reports });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = ["SUPER_ADMIN", "FACTORY_MANAGER"];
  if (!allowed.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { type, title } = createSchema.parse(body);
    const factoryId = session.user.factoryId!;

    const now = new Date();
    let fromDate: Date;
    if (type === "DAILY") fromDate = startOfDay(now);
    else if (type === "WEEKLY") fromDate = subDays(now, 7);
    else fromDate = subMonths(now, 1);

    const [orders, defects, inspections] = await Promise.all([
      prisma.productionOrder.findMany({
        where: { factoryId, createdAt: { gte: fromDate } },
        include: { product: { select: { name: true } } },
      }),
      prisma.defect.groupBy({
        by: ["severity"],
        _count: true,
        _sum: { estimatedCost: true },
        where: { reportedAt: { gte: fromDate } },
      }),
      prisma.qualityInspection.groupBy({
        by: ["result"],
        _count: true,
        where: { inspectedAt: { gte: fromDate } },
      }),
    ]);

    const totalProduced = orders.reduce((s, o) => s + o.completedQty, 0);
    const totalTarget = orders.reduce((s, o) => s + o.targetQty, 0);
    const totalDefectCost = defects.reduce((s, d) => s + (d._sum.estimatedCost ?? 0), 0);

    const reportData = {
      period: { from: fromDate, to: now },
      production: {
        totalOrders: orders.length,
        totalTarget,
        totalProduced,
        efficiency: totalTarget > 0 ? Math.round((totalProduced / totalTarget) * 100) : 0,
        byStatus: orders.reduce<Record<string, number>>((acc, o) => {
          acc[o.status] = (acc[o.status] ?? 0) + 1;
          return acc;
        }, {}),
      },
      quality: {
        inspections: inspections.map((i) => ({ result: i.result, count: i._count })),
        defects: defects.map((d) => ({
          severity: d.severity,
          count: d._count,
          cost: d._sum.estimatedCost ?? 0,
        })),
        totalDefectCost,
      },
    };

    const report = await prisma.report.create({
      data: {
        title: title ?? `${type} Report – ${now.toLocaleDateString()}`,
        type,
        factoryId,
        createdById: session.user.id,
        data: reportData,
        period: type,
      },
    });

    return NextResponse.json(report, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
