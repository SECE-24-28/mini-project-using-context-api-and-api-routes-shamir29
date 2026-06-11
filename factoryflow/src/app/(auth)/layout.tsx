import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col bg-primary text-primary-foreground p-10 justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 font-bold text-lg">
            FF
          </div>
          <span className="font-bold text-xl">FactoryFlow AI</span>
        </div>
        <div className="space-y-4">
          <h2 className="text-4xl font-bold leading-tight">
            Smart Manufacturing Production Tracking
          </h2>
          <p className="text-primary-foreground/80 text-lg">
            Manage production orders, inventory, quality control, and workforce from a
            single intelligent dashboard.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          {[
            { value: "98%", label: "Uptime" },
            { value: "2.4x", label: "Efficiency Gain" },
            { value: "40%", label: "Defect Reduction" },
          ].map(({ value, label }) => (
            <div key={label} className="rounded-xl bg-white/10 p-4">
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-sm text-primary-foreground/70">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex items-center justify-center p-8">{children}</div>
    </div>
  );
}
