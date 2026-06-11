import { UserRole } from "@prisma/client";

export const PERMISSIONS = {
  // User management
  "users:read": [UserRole.SUPER_ADMIN, UserRole.FACTORY_MANAGER],
  "users:write": [UserRole.SUPER_ADMIN],

  // Production
  "production:read": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.PRODUCTION_SUPERVISOR,
    UserRole.WORKER,
  ],
  "production:write": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.PRODUCTION_SUPERVISOR,
  ],

  // Workers
  "workers:read": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.PRODUCTION_SUPERVISOR,
  ],
  "workers:write": [UserRole.SUPER_ADMIN, UserRole.FACTORY_MANAGER],

  // Inventory
  "inventory:read": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.INVENTORY_MANAGER,
    UserRole.PRODUCTION_SUPERVISOR,
  ],
  "inventory:write": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.INVENTORY_MANAGER,
  ],

  // Quality
  "quality:read": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.QUALITY_INSPECTOR,
    UserRole.PRODUCTION_SUPERVISOR,
  ],
  "quality:write": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.QUALITY_INSPECTOR,
  ],

  // Defects
  "defects:read": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.QUALITY_INSPECTOR,
    UserRole.PRODUCTION_SUPERVISOR,
  ],
  "defects:write": [
    UserRole.SUPER_ADMIN,
    UserRole.FACTORY_MANAGER,
    UserRole.QUALITY_INSPECTOR,
  ],

  // Reports
  "reports:read": [UserRole.SUPER_ADMIN, UserRole.FACTORY_MANAGER],
  "reports:write": [UserRole.SUPER_ADMIN, UserRole.FACTORY_MANAGER],

  // Settings
  "settings:read": [UserRole.SUPER_ADMIN, UserRole.FACTORY_MANAGER],
  "settings:write": [UserRole.SUPER_ADMIN],
} as const;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly UserRole[]).includes(role);
}

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  FACTORY_MANAGER: "Factory Manager",
  PRODUCTION_SUPERVISOR: "Production Supervisor",
  QUALITY_INSPECTOR: "Quality Inspector",
  INVENTORY_MANAGER: "Inventory Manager",
  WORKER: "Worker",
};
