"use client";

import { useEffect } from "react";
import { Bell, CheckCheck, Loader2, AlertTriangle, Package, Factory, Info } from "lucide-react";
import { useNotifications, useMarkNotificationsRead } from "@/hooks/use-api";
import { useNotificationStore } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatDateTime } from "@/lib/utils";
import type { NotificationType } from "@prisma/client";

const TYPE_ICON: Record<string, React.ElementType> = {
  LOW_STOCK: Package,
  PRODUCTION_DELAY: Factory,
  QUALITY_FAILURE: AlertTriangle,
  ASSIGNMENT: Info,
  DEADLINE_REMINDER: Bell,
  GENERAL: Bell,
};

const TYPE_COLOR: Record<string, string> = {
  LOW_STOCK: "text-amber-500 bg-amber-50 dark:bg-amber-950",
  PRODUCTION_DELAY: "text-blue-500 bg-blue-50 dark:bg-blue-950",
  QUALITY_FAILURE: "text-red-500 bg-red-50 dark:bg-red-950",
  ASSIGNMENT: "text-indigo-500 bg-indigo-50 dark:bg-indigo-950",
  DEADLINE_REMINDER: "text-orange-500 bg-orange-50 dark:bg-orange-950",
  GENERAL: "text-gray-500 bg-gray-50 dark:bg-gray-950",
};

export default function NotificationsPage() {
  const { data, isLoading } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const { setUnreadCount } = useNotificationStore();

  useEffect(() => {
    if (data?.unreadCount !== undefined) {
      setUnreadCount(data.unreadCount);
    }
  }, [data?.unreadCount, setUnreadCount]);

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">
            {data?.unreadCount ?? 0} unread notifications
          </p>
        </div>
        {(data?.unreadCount ?? 0) > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => markRead.mutate(undefined)}
            disabled={markRead.isPending}
          >
            {markRead.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CheckCheck className="mr-2 h-4 w-4" />
            )}
            Mark All Read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !data?.notifications?.length ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
          <Bell className="h-12 w-12" />
          <p className="font-medium">No notifications yet</p>
          <p className="text-sm">You&apos;re all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.notifications.map((n: Record<string, unknown>) => {
            const Icon = TYPE_ICON[n.type as string] ?? Bell;
            const colorClass = TYPE_COLOR[n.type as string] ?? TYPE_COLOR.GENERAL;
            return (
              <Card
                key={n.id as string}
                className={cn(
                  "cursor-pointer transition-colors hover:bg-muted/30",
                  !n.isRead && "border-primary/30 bg-primary/5"
                )}
                onClick={() => {
                  if (!n.isRead) markRead.mutate(n.id as string);
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", colorClass)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn("text-sm font-medium", !n.isRead && "font-semibold")}>
                          {n.title as string}
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          {!n.isRead && (
                            <span className="h-2 w-2 rounded-full bg-primary" />
                          )}
                          <Badge variant="outline" className="text-xs">
                            {(n.type as string).replace("_", " ")}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{n.message as string}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDateTime(n.createdAt as string)}
                      </p>
                    </div>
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
