import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  employeeId: z.string().min(2),
  departmentId: z.string().optional(),
  position: z.string().optional(),
  skills: z.array(z.string()).default([]),
  hireDate: z.string(),
  salary: z.number().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 20);
  const search = searchParams.get("search") ?? "";
  const departmentId = searchParams.get("departmentId");

  const where: Record<string, unknown> = {};
  if (departmentId) where.departmentId = departmentId;
  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: "insensitive" } } },
      { employeeId: { contains: search, mode: "insensitive" } },
      { position: { contains: search, mode: "insensitive" } },
    ];
  }

  const [workers, total] = await Promise.all([
    prisma.worker.findMany({
      where,
      include: {
        user: { select: { name: true, email: true, image: true } },
        department: { select: { name: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.worker.count({ where }),
  ]);

  return NextResponse.json({ workers, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = ["SUPER_ADMIN", "FACTORY_MANAGER"];
  if (!allowed.includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const tempPassword = await bcrypt.hash("FactoryFlow@2024", 12);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: tempPassword,
        role: "WORKER",
        factoryId: session.user.factoryId,
      },
    });

    const worker = await prisma.worker.create({
      data: {
        userId: user.id,
        employeeId: data.employeeId,
        departmentId: data.departmentId,
        position: data.position,
        skills: data.skills,
        hireDate: new Date(data.hireDate),
        salary: data.salary,
      },
      include: {
        user: { select: { name: true, email: true } },
        department: { select: { name: true } },
      },
    });

    return NextResponse.json(worker, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
