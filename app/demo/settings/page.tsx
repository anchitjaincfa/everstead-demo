import { OperationsSettings } from "../../../components/secondary/OperationsSettings";
import { DemoSurface, PageIntro } from "../../../components/secondary/PageShell";

export default function SettingsPage() {
  return <DemoSurface><PageIntro eyebrow="Operations controls" title="Small switches, explicit blast radius." description="This local demonstration shows deterministic templates and independent kill switches. It has no backend, does not persist changes, and cannot affect a real workflow." flag="Illustrative configuration" /><OperationsSettings /></DemoSurface>;
}
