"use client";

import { useState } from "react";
import { Search, AlertTriangle, Boxes, Loader2 } from "lucide-react";
import { useInventory } from "@/hooks/use-api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { InventoryChart } from "@/components/charts/inventory-chart";
import { StatCard } from "@/components/dashboard/stat-card";

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const { data, isLoading } = useInventory({
    ...(search && { search }),
    ...(lowStockOnly && { lowStock: "true" }),
  });

  const items = data?.items ?? [];
  const lowStockItems = items.filter(
    (i: Record<string, number>) => i.quantity <= i.minStock
  );
  const totalValue = items.reduce(
    (s: number, i: Record<string, unknown>) => {
      const qty = i.quantity as number;
      const material = i.material as Record<string, number> | undefined;
      return s + qty * (material?.unitCost ?? 0);
    },
    0
  );

  const chartData = items.slice(0, 10).map((i: Record<string, unknown>) => ({
    name: (i.material as Record<string, string>).name,
    quantity: i.quantity as number,
    minStock: i.minStock as number,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
        <p className="text-muted-foreground">Raw materials and stock management</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Items" value={data?.total ?? 0} icon={Boxes} />
        <StatCard
          title="Low Stock Alerts"
          value={lowStockItems.length}
          changeType={lowStockItems.length > 0 ? "negative" : "positive"}
          change={lowStockItems.length > 0 ? "Needs restocking" : "All OK"}
          icon={AlertTriangle}
          iconColor={lowStockItems.length > 0 ? "text-red-500" : "text-primary"}
        />
        <StatCard
          title="Inventory Value"
          value={`$${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          icon={Boxes}
        />
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Stock Levels</CardTitle>
          </CardHeader>
          <CardContent>
            <InventoryChart data={chartData} />
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search materials..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          variant={lowStockOnly ? "default" : "outline"}
          onClick={() => setLowStockOnly(!lowStockOnly)}
        >
          <AlertTriangle className="mr-2 h-4 w-4" />
          Low Stock Only
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !items.length ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
              <Boxes className="h-12 w-12" />
              <p className="font-medium">No inventory items found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    {["Material", "Code", "Stock Level", "Quantity", "Unit", "Location", "Status"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item: Record<string, unknown>) => {
                    const material = item.material as Record<string, unknown>;
                    const qty = item.quantity as number;
                    const min = item.minStock as number;
                    const max = item.maxStock as number | null;
                    const isLow = qty <= min;
                    const pct = max ? Math.min((qty / max) * 100, 100) : null;

                    return (
                      <tr key={item.id as string} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium">{material.name as string}</td>
                        <td className="px-4 py-3 font-mono text-xs">{material.code as string}</td>
                        <td className="px-4 py-3 w-32">
                          {pct !== null ? (
                            <div className="space-y-1">
                              <Progress
                                value={pct}
                                className={`h-1.5 ${isLow ? "[&>div]:bg-red-500" : ""}`}
                              />
                              <p className="text-xs text-muted-foreground">{Math.round(pct)}%</p>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {qty}
                          <span className="text-xs text-muted-foreground ml-1">/ {min} min</span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{material.unit as string}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {(item.location as string) || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={isLow ? "destructive" : "success"}>
                            {isLow ? "Low Stock" : "In Stock"}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
