import type { ReactNode } from "react";
import { AppShell } from "@/components/chrome/AppShell";
import { DemoProvider } from "@/components/demo/DemoProvider";
import { DemoSubnav } from "@/components/secondary/DemoSubnav";

export default function DemoLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <DemoProvider>
      <AppShell><DemoSubnav />{children}</AppShell>
    </DemoProvider>
  );
}
