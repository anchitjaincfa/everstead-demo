import { notFound } from "next/navigation";
import { seedCaseById, seedCases } from "@everstead/seed";
import { PacketView } from "@/components/case/PacketView";

export const dynamicParams = false;
export function generateStaticParams() { return seedCases.map((item) => ({ id: item.id })); }

export default async function PacketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const caseFile = seedCaseById(id);
  if (!caseFile) notFound();
  return <PacketView initialCase={caseFile} />;
}
