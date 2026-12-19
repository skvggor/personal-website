"use client";

import type { ReactNode } from "react";

export default function PageTransition({
  children,
}: {
  readonly children: ReactNode;
}) {
  return <>{children}</>;
}
