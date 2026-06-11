"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Loader2, ClipboardCheck, CheckCircle2, XCircle } from "lucide-react";
import { useQualityInspections, useCreateInspection } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/lib/utils";

const schema = z.object({
  batchId: z.string().min(1),
  productId: z.string().min(1),
  result: z.enum(["PASSED", "FAILED", "CONDITIONAL"]),
  score: z.coerce.number().min(0).max(100).optional(),
  passedQty: z.coerce.number().min(0).default(0),
  failedQty: z.coerce.number().min(0).default(0),
  notes: z.string().optional(),
});
type FormData = {
  batchId: string;
  productId: string;
  result: "PASSED" | "FAILED" | "CONDITIONAL";
  score?: number;
  passedQty: number;
  failedQty: number;
  notes?: string;
};

const RESULT_VARIANT: Record<string, "success" | "destructive" | "warning"> = {
  PASSED: "success",
  FAILED: "destructive",
  CONDITIONAL: "warning",
};

export default function QualityPage() {
  const [search, setSearch] = useState("");
  const [result, setResult] = useState("");
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQualityInspections({
    ...(result && { result }),
  });
  const createInspection = useCreateInspection();

  const { register, handleSubmit, setValue, reset, formState: { errors, isSubmitting } } =
    useForm<FormData>({ resolver: zodResolver(schema) as never });

  async function onSubmit(formData: FormData) {
    await createInspection.mutateAsync(formData);
    reset();
    setOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quality Control</h1>
          <p className="text-muted-foreground">Inspection records and quality scores</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> New Inspection</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Record Inspection</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Batch ID</Label>
                  <Input placeholder="batch-id" {...register("batchId")} />
                  {errors.batchId && <p className="text-xs text-destructive">{errors.batchId.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Product ID</Label>
                  <Input placeholder="product-id" {...register("productId")} />
                  {errors.productId && <p className="text-xs text-destructive">{errors.productId.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Result</Label>
                <Select onValueChange={(v) => setValue("result", v as FormData["result"])}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select result" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PASSED">Passed</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                    <SelectItem value="CONDITIONAL">Conditional</SelectItem>
                  </SelectContent>
                </Select>
                {errors.result && <p className="text-xs text-destructive">{errors.result.message}</p>}
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Score (%)</Label>
                  <Input type="number" min={0} max={100} placeholder="95" {...register("score")} />
                </div>
                <div className="space-y-2">
                  <Label>Passed Qty</Label>
                  <Input type="number" min={0} placeholder="480" {...register("passedQty")} />
                </div>
                <div className="space-y-2">
                  <Label>Failed Qty</Label>
                  <Input type="number" min={0} placeholder="20" {...register("failedQty")} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input placeholder="Inspection notes..." {...register("notes")} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Record Inspection
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-3">
        <Select value={result} onValueChange={setResult}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All results" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Results</SelectItem>
            <SelectItem value="PASSED">Passed</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
            <SelectItem value="CONDITIONAL">Conditional</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !data?.inspections?.length ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
              <ClipboardCheck className="h-12 w-12" />
              <p className="font-medium">No inspections recorded</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    {["Batch", "Product", "Score", "Passed", "Failed", "Date", "Result"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.inspections.map((insp: Record<string, unknown>) => {
                    const product = insp.product as Record<string, string>;
                    const batch = insp.batch as Record<string, string>;
                    return (
                      <tr key={insp.id as string} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs">{batch.batchNumber}</td>
                        <td className="px-4 py-3 font-medium">{product.name}</td>
                        <td className="px-4 py-3">
                          {insp.score != null ? (
                            <span className="font-semibold">{insp.score as number}%</span>
                          ) : "—"}
                        </td>
                        <td className="px-4 py-3 text-emerald-600 font-medium">{insp.passedQty as number}</td>
                        <td className="px-4 py-3 text-red-500 font-medium">{insp.failedQty as number}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {formatDateTime(insp.inspectedAt as string)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={RESULT_VARIANT[insp.result as string]}>
                            {insp.result as string}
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
