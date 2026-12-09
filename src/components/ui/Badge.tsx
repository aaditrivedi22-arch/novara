import type { ReactNode } from "react";

type Variant = "neutral" | "accent" | "sale" | "success" | "demo";

type Props = {
  variant?: Variant;
  children: ReactNode;
  className?: string;
};

export function Badge({ variant = "neutral", children, className }: Props) {
  return <span className={`badge badge--${variant} ${className ?? ""}`}>{children}</span>;
}
