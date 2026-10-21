import { notFound } from "next/navigation";
import { seedCaseById, seedCases } from "@everstead/seed";
import { CaseWorkspace } from "@/components/case/CaseWorkspace";

export const dynamicParams = false;

export function generateStaticParams() {
  return seedCases.map((caseFile) => ({ id: caseFile.id }));
}

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caseFile = seedCaseById(id);
  if (!caseFile) notFound();
  return <CaseWorkspace initialCase={caseFile} />;
}
