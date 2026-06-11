"use client";

import { Settings, User, Building2, Shield } from "lucide-react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_LABELS } from "@/lib/permissions";
import { getInitials } from "@/lib/utils";
import type { UserRole } from "@prisma/client";

export default function SettingsPage() {
  const { data: session } = useSession();

  if (!session) return null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account and factory settings</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile"><User className="mr-2 h-4 w-4" /> Profile</TabsTrigger>
          <TabsTrigger value="factory"><Building2 className="mr-2 h-4 w-4" /> Factory</TabsTrigger>
          <TabsTrigger value="security"><Shield className="mr-2 h-4 w-4" /> Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Your personal account details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={session.user.image ?? undefined} />
                  <AvatarFallback className="text-lg">
                    {getInitials(session.user.name || session.user.email)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-lg">{session.user.name}</p>
                  <p className="text-muted-foreground">{session.user.email}</p>
                  <Badge className="mt-1">
                    {ROLE_LABELS[session.user.role as UserRole]}
                  </Badge>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-muted-foreground">User ID</p>
                  <p className="font-mono text-xs mt-1">{session.user.id}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Factory ID</p>
                  <p className="font-mono text-xs mt-1">{session.user.factoryId ?? "—"}</p>
                </div>
                <div>
                  <p className="font-medium text-muted-foreground">Role</p>
                  <p className="mt-1">{ROLE_LABELS[session.user.role as UserRole]}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="factory" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Factory Settings</CardTitle>
              <CardDescription>Configure your factory information</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-40 items-center justify-center text-muted-foreground">
                <div className="text-center space-y-2">
                  <Building2 className="h-10 w-10 mx-auto" />
                  <p>Factory configuration coming soon</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Manage passwords and authentication</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-40 items-center justify-center text-muted-foreground">
                <div className="text-center space-y-2">
                  <Shield className="h-10 w-10 mx-auto" />
                  <p>Security settings coming soon</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
