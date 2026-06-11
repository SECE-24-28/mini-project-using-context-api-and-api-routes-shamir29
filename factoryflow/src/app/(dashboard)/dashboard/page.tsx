import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ProductionChart } from "@/components/charts/production-chart";
import { DefectPieChart } from "@/components/charts/defect-chart";
import {
  Factory,
  Users,
  Boxes,
  AlertTriangle,
  ClipboardCheck,
  TrendingUp,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { formatNumber, formatDate, calculateEfficiency } from "@/lib/utils";

async function getDashboardData(factoryId: string | null) {
  const where = factoryId ? { factoryId } : {};

  const [
    totalOrders,
    activeOrders,
    completedOrders,
    totalWorkers,
    lowStockItems,
    openDefects,
    recentOrders,
    defectsBySeverity,
  ] = await Promise.all([
    prisma.productionOrder.count({ where }),
    prisma.productionOrder.count({ where: { ...where, status: "IN_PROGRESS" } }),
    prisma.productionOrder.count({ where: { ...where, status: "COMPLETED" } }),
    prisma.worker.count({ where: factoryId ? { department: { factoryId } } : {} }),
    prisma.inventory.count({
      where: factoryId
        ? { factoryId, quantity: { lte: prisma.inventory.fields.minStock } }
        : { quantity: { lte: prisma.inventory.fields.minStock } },
    }),
    prisma.defect.count({ where: { isResolved: false } }),
    prisma.productionOrder.findMany({
      where,
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { product: { select: { name: true } } },
    }),
    prisma.defect.groupBy({
      by: ["severity"],
      _count: true,
      where: { isResolved: false },
    }),
  ]);

  return {
    totalOrders,
    activeOrders,
    completedOrders,
    totalWorkers,
    lowStockItems,
    openDefects,
    recentOrders,
    defectsBySeverity,
  };
}

// Generate mock chart data for demo
function generateProductionChartData() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return days.map((date) => ({
    date,
    target: Math.floor(Math.random() * 200 + 300),
    completed: Math.floor(Math.random() * 200 + 250),
  }));
}

const STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "destructive" | "info"> = {
  PENDING: "warning",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "destructive",
  ON_HOLD: "secondary" as "default",
};

export default async function DashboardPage() {
  const session = await auth();
  const data = await getDashboardData(session?.user.factoryId ?? null);
  const chartData = generateProductionChartData();

  const defectPieData = data.defectsBySeverity.map((d) => ({
    severity: d.severity,
    count: d._count,
  }));

  const efficiency =
    data.totalOrders > 0
      ? calculateEfficiency(data.completedOrders, data.totalOrders)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {session?.user.name}. Here&apos;s your factory overview.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Orders"
          value={formatNumber(data.activeOrders)}
          change={`${data.totalOrders} total orders`}
          changeType="neutral"
          icon={Factory}
        />
        <StatCard
          title="Active Workers"
          value={formatNumber(data.totalWorkers)}
          change="Across all departments"
          changeType="neutral"
          icon={Users}
        />
        <StatCard
          title="Low Stock Alerts"
          value={formatNumber(data.lowStockItems)}
          change={data.lowStockItems > 0 ? "Needs attention" : "All stocked"}
          changeType={data.lowStockItems > 0 ? "negative" : "positive"}
          icon={Boxes}
          iconColor={data.lowStockItems > 0 ? "text-red-500" : "text-primary"}
        />
        <StatCard
          title="Open Defects"
          value={formatNumber(data.openDefects)}
          change={data.openDefects > 0 ? "Unresolved issues" : "No open defects"}
          changeType={data.openDefects > 0 ? "negative" : "positive"}
          icon={AlertTriangle}
          iconColor={data.openDefects > 0 ? "text-amber-500" : "text-primary"}
        />
      </div>

      {/* Efficiency banner */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Overall Production Efficiency</span>
            </div>
            <span className="text-sm font-bold text-primary">{efficiency}%</span>
          </div>
          <Progress value={efficiency} className="h-2" />
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Production Overview</CardTitle>
            <CardDescription>Target vs completed units this week</CardDescription>
          </CardHeader>
          <CardContent>
            <ProductionChart data={chartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Defects by Severity</CardTitle>
            <CardDescription>Unresolved defects breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            {defectPieData.length > 0 ? (
              <DefectPieChart data={defectPieData} />
            ) : (
              <div className="flex h-64 items-center justify-center text-muted-foreground">
                <div className="text-center space-y-2">
                  <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
                  <p className="font-medium">No open defects</p>
                  <p className="text-sm">Great quality control!</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Production Orders</CardTitle>
          <CardDescription>Latest 5 orders</CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentOrders.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-muted-foreground">
              <p>No production orders yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">{order.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">{order.product.name}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Due</p>
                      <p className="text-xs font-medium">{formatDate(order.dueDate)}</p>
                    </div>
                    <Progress
                      value={calculateEfficiency(order.completedQty, order.targetQty)}
                      className="w-20 h-1.5"
                    />
                    <Badge variant={STATUS_VARIANT[order.status] ?? "default"}>
                      {order.status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
