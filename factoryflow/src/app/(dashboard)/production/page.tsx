"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Loader2, Factory } from "lucide-react";
import { useProductionOrders, useCreateProductionOrder } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate, calculateEfficiency } from "@/lib/utils";

const schema = z.object({
  productId: z.string().min(1, "Product is required"),
  targetQty: z.coerce.number().positive("Must be positive"),
  startDate: z.string().min(1, "Required"),
  dueDate: z.string().min(1, "Required"),
  priority: z.coerce.number().min(1).max(5).default(1),
  notes: z.string().optional(),
});
type FormData = {
  productId: string;
  targetQty: number;
  startDate: string;
  dueDate: string;
  priority: number;
  notes?: string;
};

const STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "destructive" | "info"> = {
  PENDING: "warning",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "destructive",
  ON_HOLD: "default",
};

export default function ProductionPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useProductionOrders({
    ...(search && { search }),
    ...(status && { status }),
  });

  const createOrder = useCreateProductionOrder();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) as never });

  async function onSubmit(formData: FormData) {
    await createOrder.mutateAsync(formData);
    reset();
    setOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Production Orders</h1>
          <p className="text-muted-foreground">Manage and track all production orders</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Order
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Production Order</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Product ID</Label>
                <Input placeholder="product-id" {...register("productId")} />
                {errors.productId && <p className="text-xs text-destructive">{errors.productId.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Target Quantity</Label>
                  <Input type="number" placeholder="500" {...register("targetQty")} />
                  {errors.targetQty && <p className="text-xs text-destructive">{errors.targetQty.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Priority (1-5)</Label>
                  <Input type="number" min={1} max={5} defaultValue={1} {...register("priority")} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input type="date" {...register("startDate")} />
                  {errors.startDate && <p className="text-xs text-destructive">{errors.startDate.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input type="date" {...register("dueDate")} />
                  {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input placeholder="Optional notes..." {...register("notes")} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Order
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search orders..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
            <SelectItem value="ON_HOLD">On Hold</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !data?.orders?.length ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
              <Factory className="h-12 w-12" />
              <p className="font-medium">No production orders found</p>
              <p className="text-sm">Create your first order to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    {["Order #", "Product", "Progress", "Target", "Due Date", "Priority", "Status"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((order: Record<string, unknown>) => {
                    const efficiency = calculateEfficiency(
                      order.completedQty as number,
                      order.targetQty as number
                    );
                    const product = order.product as Record<string, string>;
                    return (
                      <tr key={order.id as string} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs font-medium">{order.orderNumber as string}</td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium">{product.name}</p>
                            <p className="text-xs text-muted-foreground">{product.sku}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 w-32">
                          <div className="space-y-1">
                            <Progress value={efficiency} className="h-1.5" />
                            <p className="text-xs text-muted-foreground">{efficiency}%</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {order.completedQty as number}/{order.targetQty as number}
                        </td>
                        <td className="px-4 py-3">{formatDate(order.dueDate as string)}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {order.priority as number}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={STATUS_VARIANT[order.status as string] ?? "default"}>
                            {(order.status as string).replace("_", " ")}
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

      {data && (
        <p className="text-xs text-muted-foreground">
          Showing {data.orders?.length ?? 0} of {data.total ?? 0} orders
        </p>
      )}
    </div>
  );
}
