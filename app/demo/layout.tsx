import type { ReactNode } from "react";
import { AppShell } from "@/components/chrome/AppShell";
import { DemoProvider } from "@/components/demo/DemoProvider";

export default function DemoLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <DemoProvider>
      <AppShell>{children}</AppShell>
    </DemoProvider>
  );
}
