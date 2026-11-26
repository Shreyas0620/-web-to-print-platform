import React from "react";
import { cn } from "@/lib/utils";

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "highlight" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary:
      "bg-[#17251F] text-[#F7F6F2] hover:bg-[#101B19] border border-transparent shadow-xs",
    secondary:
      "bg-[#658B73] text-white hover:bg-[#547560] border border-transparent",
    highlight:
      "bg-[#C78952] text-white hover:bg-[#b37844] border border-transparent",
    outline:
      "bg-white text-[#17251F] border border-[#E7E7E0] hover:border-[#17251F]",
    ghost: "bg-transparent text-[#17251F] hover:bg-[#E7E7E0]/60",
    danger: "bg-red-700 text-white hover:bg-red-800 border border-transparent",
  };

  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-base",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17251F] disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[#E7E7E0] bg-white shadow-[0_1px_2px_rgba(16,27,25,0.04)]",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "sage" | "copper" | "dark" | "danger";
}) {
  const tones = {
    neutral: "bg-[#F7F6F2] text-[#747A75] border-[#E7E7E0]",
    sage: "bg-[#658B73]/15 text-[#17251F] border-[#658B73]/30",
    copper: "bg-[#C78952]/15 text-[#7a4b21] border-[#C78952]/30",
    dark: "bg-[#17251F] text-[#F7F6F2] border-[#17251F]",
    danger: "bg-red-50 text-red-800 border-red-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-medium tracking-wide",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-10 w-full rounded-md border border-[#E7E7E0] bg-white px-3 py-2 text-sm text-[#17251F] placeholder:text-[#747A75] focus:border-[#17251F] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "flex h-10 w-full rounded-md border border-[#E7E7E0] bg-white px-3 py-2 text-sm text-[#17251F] focus:border-[#17251F] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}
