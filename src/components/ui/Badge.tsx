import type { ReactNode } from "react";

type BadgeVariant = "blue" | "emerald" | "amber" | "slate" | "red";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  blue: "bg-blue-50 text-blue-700 ring-blue-200/80",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  amber: "bg-amber-50 text-amber-700 ring-amber-200/80",
  slate: "bg-slate-100 text-slate-700 ring-slate-200/80",
  red: "bg-rose-50 text-rose-700 ring-rose-200/80",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({
  children,
  variant = "blue",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
