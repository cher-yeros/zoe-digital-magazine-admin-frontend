import React from "react";
import { ADMIN_BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  showText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = "md",
  className,
  showText = true,
}) => {
  const sizeClasses = {
    sm: "h-6 w-6 text-[0.6rem]",
    md: "h-8 w-8 text-xs",
    lg: "h-12 w-12 text-sm",
    xl: "h-16 w-16 text-base",
  };

  const textSizeClasses = {
    sm: "text-sm",
    md: "text-lg",
    lg: "text-2xl",
    xl: "text-4xl",
  };

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground shadow-brand",
          sizeClasses[size],
        )}
      >
        {ADMIN_BRAND.mark}
      </div>
      {showText && (
        <span
          className={cn(
            "font-heading font-semibold text-[var(--heading-color)]",
            textSizeClasses[size],
          )}
        >
          {ADMIN_BRAND.name}
        </span>
      )}
    </div>
  );
};

interface BrandButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const BrandButton: React.FC<BrandButtonProps> = ({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center rounded-md font-medium transition-all duration-200 focus-brand-ring";

  const variantClasses = {
    primary:
      "bg-primary text-primary-foreground shadow-brand hover:bg-[var(--brand-navy-dark)] hover:-translate-y-0.5",
    secondary:
      "bg-secondary text-secondary-foreground hover:bg-[var(--spark-gold-light)]",
    outline:
      "border border-primary text-primary hover:bg-primary hover:text-primary-foreground",
    ghost: "text-primary hover:bg-primary/10",
  };

  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
};

interface BrandCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "gradient" | "outlined";
  hover?: boolean;
}

export const BrandCard: React.FC<BrandCardProps> = ({
  variant = "default",
  hover = true,
  className,
  children,
  ...props
}) => {
  const baseClasses = "rounded-2xl border transition-all duration-300";

  const variantClasses = {
    default: "border-border bg-card shadow-brand",
    gradient: "border-transparent bg-brand-gradient text-white shadow-brand-lg",
    outlined: "border-primary bg-transparent",
  };

  const hoverClasses = hover ? "hover:-translate-y-0.5 hover-brand-glow" : "";

  return (
    <div
      className={cn(
        baseClasses,
        variantClasses[variant],
        hoverClasses,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
};

interface BrandBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "secondary" | "success" | "warning" | "error";
  size?: "sm" | "md" | "lg";
}

export const BrandBadge: React.FC<BrandBadgeProps> = ({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center rounded-md font-medium";

  const variantClasses = {
    primary: "bg-primary text-primary-foreground",
    secondary: "bg-secondary text-secondary-foreground",
    success: "bg-accent text-accent-foreground",
    warning: "bg-amber-100 text-amber-800",
    error: "bg-rose-100 text-rose-700",
  };

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-1.5 text-base",
  };

  return (
    <span
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
};

interface BrandInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: "default" | "outlined" | "filled";
}

export const BrandInput: React.FC<BrandInputProps> = ({
  variant = "default",
  className,
  ...props
}) => {
  const baseClasses =
    "w-full rounded-md px-3 py-2.5 transition-all duration-200 focus-brand-ring";

  const variantClasses = {
    default: "border border-input bg-background",
    outlined: "border-2 border-primary bg-transparent",
    filled: "border-0 bg-muted",
  };

  return (
    <input
      className={cn(baseClasses, variantClasses[variant], className)}
      {...props}
    />
  );
};
