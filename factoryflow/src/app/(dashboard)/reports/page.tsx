"use client";

import { useState } from "react";
import { FileBarChart, Plus, Loader2, Download, Calendar } from "lucide-react";
import { useReports, useGenerateReport } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/lib/utils";

export default function ReportsPage() {
  const [reportType, setReportType] = useState("MONTHLY");
  const { data, isLoading } = useReports();
  const generateReport = useGenerateReport();

  async function handleGenerate() {
    await generateReport.mutateAsync({ type: reportType });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
          <p className="text-muted-foreground">Generate and download factory reports</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={reportType} onValueChange={setReportType}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DAILY">Daily</SelectItem>
              <SelectItem value="WEEKLY">Weekly</SelectItem>
              <SelectItem value="MONTHLY">Monthly</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleGenerate} disabled={generateReport.isPending}>
            {generateReport.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            Generate Report
          </Button>
        </div>
      </div>

      {/* Report cards */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !data?.reports?.length ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
          <FileBarChart className="h-12 w-12" />
          <p className="font-medium">No reports generated yet</p>
          <p className="text-sm">Generate your first report above</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.reports.map((report: Record<string, unknown>) => {
            const createdBy = report.createdBy as Record<string, string>;
            const reportData = report.data as Record<string, unknown>;
            const production = reportData?.production as Record<string, unknown>;
            const quality = reportData?.quality as Record<string, unknown>;

            return (
              <Card key={report.id as string} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-base">{report.title as string}</CardTitle>
                      <CardDescription className="text-xs">
                        By {createdBy?.name ?? "Unknown"}
                      </CardDescription>
                    </div>
                    <Badge variant="secondary">{report.period as string}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {production && (
                    <div className="space-y-1 text-sm">
                      <p className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Production</p>
                      <div className="grid grid-cols-2 gap-1 text-xs">
                        <span className="text-muted-foreground">Orders:</span>
                        <span className="font-medium">{production.totalOrders as number}</span>
                        <span className="text-muted-foreground">Efficiency:</span>
                        <span className="font-medium text-emerald-600">{production.efficiency as number}%</span>
                        <span className="text-muted-foreground">Produced:</span>
                        <span className="font-medium">{production.totalProduced as number}</span>
                      </div>
                    </div>
                  )}
                  {quality && (
                    <div className="space-y-1 text-sm">
                      <p className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Quality</p>
                      <div className="grid grid-cols-2 gap-1 text-xs">
                        <span className="text-muted-foreground">Defect Cost:</span>
                        <span className="font-medium text-red-500">
                          ${((quality.totalDefectCost as number) ?? 0).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDateTime(report.createdAt as string)}
                    </span>
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                      <Download className="h-3 w-3" /> Export
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
