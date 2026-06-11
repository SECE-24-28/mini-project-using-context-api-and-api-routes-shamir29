import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { subDays, format } from "date-fns";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const factoryId = session.user.factoryId;
  const where = factoryId ? { factoryId } : {};

  const thirtyDaysAgo = subDays(new Date(), 30);

  const [
    ordersByStatus,
    defectTrend,
    topDefectTypes,
    workerCount,
    lowStockCount,
    recentInspections,
  ] = await Promise.all([
    prisma.productionOrder.groupBy({
      by: ["status"],
      _count: true,
      where,
    }),
    prisma.defect.findMany({
      where: { reportedAt: { gte: thirtyDaysAgo } },
      select: { reportedAt: true, severity: true, estimatedCost: true },
      orderBy: { reportedAt: "asc" },
    }),
    prisma.defect.groupBy({
      by: ["type"],
      _count: true,
      _sum: { estimatedCost: true },
      orderBy: { _count: { type: "desc" } },
      take: 5,
    }),
    prisma.worker.count(),
    prisma.inventory.count({
      where: factoryId
        ? { factoryId, quantity: { lte: prisma.inventory.fields.minStock } }
        : { quantity: { lte: prisma.inventory.fields.minStock } },
    }),
    prisma.qualityInspection.findMany({
      take: 10,
      orderBy: { inspectedAt: "desc" },
      include: {
        product: { select: { name: true } },
        batch: { select: { batchNumber: true } },
      },
    }),
  ]);

  // Group defect trend by day
  const defectsByDay = defectTrend.reduce<Record<string, { count: number; cost: number }>>(
    (acc, d) => {
      const day = format(new Date(d.reportedAt), "MMM dd");
      if (!acc[day]) acc[day] = { count: 0, cost: 0 };
      acc[day].count++;
      acc[day].cost += d.estimatedCost ?? 0;
      return acc;
    },
    {}
  );

  return NextResponse.json({
    ordersByStatus,
    defectTrendData: Object.entries(defectsByDay).map(([date, v]) => ({ date, ...v })),
    topDefectTypes: topDefectTypes.map((d) => ({
      type: d.type,
      count: d._count,
      cost: d._sum.estimatedCost ?? 0,
    })),
    workerCount,
    lowStockCount,
    recentInspections,
  });
}
