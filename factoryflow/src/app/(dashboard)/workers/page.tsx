"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Loader2, Users, Briefcase } from "lucide-react";
import { useWorkers, useCreateWorker } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDate, getInitials } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  employeeId: z.string().min(2),
  position: z.string().optional(),
  hireDate: z.string().min(1, "Required"),
  salary: z.coerce.number().optional(),
});
type FormData = z.infer<typeof schema>;

export default function WorkersPage() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useWorkers({ ...(search && { search }) });
  const createWorker = useCreateWorker();

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(formData: FormData) {
    await createWorker.mutateAsync(formData);
    reset();
    setOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workers</h1>
          <p className="text-muted-foreground">Manage your workforce</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Add Worker</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Worker</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input placeholder="Jane Smith" {...register("name")} />
                  {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Employee ID</Label>
                  <Input placeholder="EMP-001" {...register("employeeId")} />
                  {errors.employeeId && <p className="text-xs text-destructive">{errors.employeeId.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Work Email</Label>
                <Input type="email" placeholder="jane@company.com" {...register("email")} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Position</Label>
                  <Input placeholder="Machine Operator" {...register("position")} />
                </div>
                <div className="space-y-2">
                  <Label>Hire Date</Label>
                  <Input type="date" {...register("hireDate")} />
                  {errors.hireDate && <p className="text-xs text-destructive">{errors.hireDate.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Monthly Salary (optional)</Label>
                <Input type="number" placeholder="3000" {...register("salary")} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Add Worker
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search workers..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Workers Grid */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !data?.workers?.length ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
          <Users className="h-12 w-12" />
          <p className="font-medium">No workers found</p>
          <p className="text-sm">Add your first worker to get started</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.workers.map((worker: Record<string, unknown>) => {
            const user = worker.user as { name: string; email: string; image?: string };
            const department = worker.department as { name: string } | null;
            const position = worker.position as string | undefined;
            const employeeId = worker.employeeId as string;
            const hireDate = worker.hireDate as string;
            return (
              <Card key={worker.id as string} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={user.image} />
                      <AvatarFallback>{getInitials(user.name || user.email)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      <div className="mt-2 space-y-1">
                        {position && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Briefcase className="h-3 w-3" />
                            <span>{position}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <span className="font-mono">{employeeId}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    {department ? (
                      <Badge variant="secondary" className="text-xs">{department.name}</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">No Dept.</Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {formatDate(hireDate)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {data && (
        <p className="text-xs text-muted-foreground">
          {data.total ?? 0} workers total
        </p>
      )}
    </div>
  );
}
