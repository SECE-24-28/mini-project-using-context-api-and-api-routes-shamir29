"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Factory } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const schema = z
  .object({
    name: z.string().min(2, "Name is required"),
    email: z.string().email("Invalid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    company: z.string().min(2, "Company name is required"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    setError(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const json = await res.json();
      setError(json.error || "Registration failed");
      return;
    }
    setSuccess(true);
  }

  if (success) {
    return (
      <Card className="w-full max-w-md text-center">
        <CardContent className="pt-8 pb-8 space-y-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto">
            <Factory className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold">Request Submitted!</h2>
          <p className="text-muted-foreground text-sm">
            Your access request has been submitted. An administrator will review and
            activate your account.
          </p>
          <Button asChild className="w-full">
            <a href="/login">Back to Sign In</a>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Request Access</CardTitle>
        <CardDescription>Create your FactoryFlow account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          {[
            { id: "name", label: "Full Name", placeholder: "John Smith", type: "text" },
            { id: "email", label: "Work Email", placeholder: "you@company.com", type: "email" },
            { id: "company", label: "Company Name", placeholder: "Acme Manufacturing", type: "text" },
            { id: "password", label: "Password", placeholder: "••••••••", type: "password" },
            { id: "confirmPassword", label: "Confirm Password", placeholder: "••••••••", type: "password" },
          ].map(({ id, label, placeholder, type }) => (
            <div key={id} className="space-y-2">
              <Label htmlFor={id}>{label}</Label>
              <Input
                id={id}
                type={type}
                placeholder={placeholder}
                {...register(id as keyof FormData)}
              />
              {errors[id as keyof FormData] && (
                <p className="text-xs text-destructive">
                  {errors[id as keyof FormData]?.message}
                </p>
              )}
            </div>
          ))}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Request Access
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <a href="/login" className="text-primary hover:underline font-medium">
              Sign In
            </a>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
