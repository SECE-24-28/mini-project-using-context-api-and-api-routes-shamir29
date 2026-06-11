import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

// ── Production ─────────────────────────────────────────────────────────────
export function useProductionOrders(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ["production", params],
    queryFn: async () => {
      const res = await fetch(`/api/production?${qs}`);
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
  });
}

export function useCreateProductionOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch("/api/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error);
      }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["production"] }),
  });
}

// ── Workers ─────────────────────────────────────────────────────────────────
export function useWorkers(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ["workers", params],
    queryFn: async () => {
      const res = await fetch(`/api/workers?${qs}`);
      if (!res.ok) throw new Error("Failed to fetch workers");
      return res.json();
    },
  });
}

export function useCreateWorker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch("/api/workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error);
      }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workers"] }),
  });
}

// ── Inventory ────────────────────────────────────────────────────────────────
export function useInventory(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ["inventory", params],
    queryFn: async () => {
      const res = await fetch(`/api/inventory?${qs}`);
      if (!res.ok) throw new Error("Failed to fetch inventory");
      return res.json();
    },
  });
}

// ── Quality ──────────────────────────────────────────────────────────────────
export function useQualityInspections(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ["quality", params],
    queryFn: async () => {
      const res = await fetch(`/api/quality?${qs}`);
      if (!res.ok) throw new Error("Failed to fetch inspections");
      return res.json();
    },
  });
}

export function useCreateInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch("/api/quality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error);
      }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["quality"] }),
  });
}

// ── Defects ──────────────────────────────────────────────────────────────────
export function useDefects(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ["defects", params],
    queryFn: async () => {
      const res = await fetch(`/api/defects?${qs}`);
      if (!res.ok) throw new Error("Failed to fetch defects");
      return res.json();
    },
  });
}

export function useCreateDefect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch("/api/defects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error);
      }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["defects"] }),
  });
}

// ── Notifications ─────────────────────────────────────────────────────────────
export function useNotifications(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: ["notifications", params],
    queryFn: async () => {
      const res = await fetch(`/api/notifications?${qs}`);
      if (!res.ok) throw new Error("Failed to fetch notifications");
      return res.json();
    },
    refetchInterval: 30_000, // Poll every 30s
  });
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id?: string) => {
      const url = id ? "/api/notifications" : "/api/notifications?markAll=true";
      const body = id ? JSON.stringify({ id }) : undefined;
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

// ── Dashboard Analytics ───────────────────────────────────────────────────────
export function useDashboardAnalytics() {
  return useQuery({
    queryKey: ["dashboard-analytics"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    refetchInterval: 60_000,
  });
}

// ── Reports ───────────────────────────────────────────────────────────────────
export function useReports() {
  return useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      const res = await fetch("/api/reports");
      if (!res.ok) throw new Error("Failed to fetch reports");
      return res.json();
    },
  });
}

export function useGenerateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { type: string; title?: string }) => {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error);
      }
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reports"] }),
  });
}
