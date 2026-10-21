import { InformantPreview } from "../../../../components/secondary/InformantPreview";
import { PageIntro, PageShell } from "../../../../components/secondary/PageShell";

export default function InformantPreviewPage() {
  return <PageShell><PageIntro eyebrow="Requester experience" title="Ask for one answer without exposing the case." description="This write-only phone preview demonstrates a narrow response channel. Its output is unverified and cannot change an approved track until an authorized coordinator reviews it." flag="Synthetic requester preview" /><InformantPreview /></PageShell>;
}
