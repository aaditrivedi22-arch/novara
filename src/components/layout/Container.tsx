import type { ReactNode } from "react";

type Props = { children: ReactNode; className?: string; as?: "div" | "section" | "main" | "article" };

export function Container({ children, className, as: Tag = "div" }: Props) {
  return <Tag className={`container ${className ?? ""}`}>{children}</Tag>;
}
