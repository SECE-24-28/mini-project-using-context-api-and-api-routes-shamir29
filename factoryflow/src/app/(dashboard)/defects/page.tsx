"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, AlertTriangle, Loader2 } from "lucide-react";
import { useDefects, useCreateDefect } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { DefectBarChart, DefectPieChart } from "@/components/charts/defect-chart";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/utils";

const schema = z.object({
  batchId: z.string().min(1),
  productId: z.string().min(1),
  type: z.string().min(1),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  description: z.string().min(1),
  rootCause: z.string().optional(),
  correctiveAction: z.string().optional(),
  quantity: z.coerce.number().min(1).default(1),
  estimatedCost: z.coerce.number().optional(),
});
type FormData = {
  batchId: string;
  productId: string;
  type: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  rootCause?: string;
  correctiveAction?: string;
  quantity: number;
  estimatedCost?: number;
};

const SEVERITY_VARIANT: Record<string, "success" | "warning" | "destructive" | "default"> = {
  LOW: "success",
  MEDIUM: "warning",
  HIGH: "destructive",
  CRITICAL: "destructive",
};

export default function DefectsPage() {
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("");
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useDefects({
    ...(search && { search }),
    ...(severity && { severity }),
    isResolved: "false",
  });
  const createDefect = useCreateDefect();

  const { register, handleSubmit, setValue, reset, formState: { errors, isSubmitting } } =
    useForm<FormData>({ resolver: zodResolver(schema) as never });

  async function onSubmit(formData: FormData) {
    await createDefect.mutateAsync(formData);
    reset();
    setOpen(false);
  }

  const stats = data?.stats ?? [];
  const totalDefects = stats.reduce((s: number, d: Record<string, number>) => s + d._count, 0);
  const totalCost = stats.reduce(
    (s: number, d: Record<string, Record<string, number>>) => s + (d._sum?.estimatedCost ?? 0),
    0
  );
  const criticalCount = stats.find((s: Record<string, string>) => s.severity === "CRITICAL")?._count ?? 0;

  const pieData = stats.map((s: Record<string, unknown>) => ({
    severity: s.severity as string,
    count: s._count as number,
  }));

  const topTypes = (data?.defects ?? [] as Record<string, unknown>[])
    .reduce((acc: Record<string, { count: number; cost: number }>, d: Record<string, unknown>) => {
      const type = d.type as string;
      if (!acc[type]) acc[type] = { count: 0, cost: 0 };
      acc[type].count++;
      acc[type].cost += ((d.estimatedCost as number) ?? 0);
      return acc;
    }, {});

  const barData = Object.entries(topTypes).map(([type, v]) => ({
    type,
    count: (v as { count: number; cost: number }).count,
    cost: (v as { count: number; cost: number }).cost,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Defect Analytics</h1>
          <p className="text-muted-foreground">Track, analyze and resolve defects</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive"><Plus className="mr-2 h-4 w-4" /> Report Defect</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Report Defect</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Batch ID</Label>
                  <Input {...register("batchId")} />
                  {errors.batchId && <p className="text-xs text-destructive">{errors.batchId.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Product ID</Label>
                  <Input {...register("productId")} />
                  {errors.productId && <p className="text-xs text-destructive">{errors.productId.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Defect Type</Label>
                  <Input placeholder="e.g. Surface Scratch" {...register("type")} />
                  {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Severity</Label>
                  <Select onValueChange={(v) => setValue("severity", v as FormData["severity"])}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.severity && <p className="text-xs text-destructive">{errors.severity.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input placeholder="Describe the defect..." {...register("description")} />
                {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Root Cause</Label>
                  <Input placeholder="Optional" {...register("rootCause")} />
                </div>
                <div className="space-y-2">
                  <Label>Corrective Action</Label>
                  <Input placeholder="Optional" {...register("correctiveAction")} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quantity</Label>
                  <Input type="number" min={1} defaultValue={1} {...register("quantity")} />
                </div>
                <div className="space-y-2">
                  <Label>Estimated Cost ($)</Label>
                  <Input type="number" placeholder="0" {...register("estimatedCost")} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" variant="destructive" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Report Defect
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Open Defects" value={totalDefects} icon={AlertTriangle} iconColor="text-amber-500" />
        <StatCard
          title="Critical Defects"
          value={criticalCount}
          changeType={criticalCount > 0 ? "negative" : "positive"}
          icon={AlertTriangle}
          iconColor="text-red-500"
        />
        <StatCard
          title="Estimated Cost"
          value={`$${totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          icon={AlertTriangle}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Defects by Type</CardTitle>
            <CardDescription>Most common defect categories</CardDescription>
          </CardHeader>
          <CardContent>
            {barData.length > 0 ? <DefectBarChart data={barData} /> : (
              <div className="flex h-64 items-center justify-center text-muted-foreground">No data</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>By Severity</CardTitle>
            <CardDescription>Severity distribution of open defects</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? <DefectPieChart data={pieData} /> : (
              <div className="flex h-64 items-center justify-center text-muted-foreground">No open defects</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search defects..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={severity} onValueChange={setSeverity}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All severities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All</SelectItem>
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !data?.defects?.length ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
              <AlertTriangle className="h-12 w-12" />
              <p className="font-medium">No defects found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    {["Type", "Product", "Batch", "Qty", "Severity", "Est. Cost", "Reported"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.defects.map((d: Record<string, unknown>) => {
                    const product = d.product as Record<string, string>;
                    const batch = d.batch as Record<string, string>;
                    return (
                      <tr key={d.id as string} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium">{d.type as string}</td>
                        <td className="px-4 py-3">{product.name}</td>
                        <td className="px-4 py-3 font-mono text-xs">{batch.batchNumber}</td>
                        <td className="px-4 py-3">{d.quantity as number}</td>
                        <td className="px-4 py-3">
                          <Badge variant={SEVERITY_VARIANT[d.severity as string] ?? "default"}>
                            {d.severity as string}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          {d.estimatedCost ? `$${(d.estimatedCost as number).toFixed(2)}` : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(d.reportedAt as string)}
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
