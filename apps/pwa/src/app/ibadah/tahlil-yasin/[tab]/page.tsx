import { redirect } from "next/navigation";
import { TahlilYasinView, type TahlilTab } from "@/components/TahlilYasinView";

const SLUG_TO_TAB: Record<string, TahlilTab> = {
  tahlil: "tahlil",
  yasin: "yasin",
  "doa-arwah": "doa",
};

export default async function TahlilYasinTabPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab } = await params;
  const activeTab = SLUG_TO_TAB[tab];
  if (!activeTab) {
    redirect("/ibadah/tahlil-yasin/tahlil");
  }
  return <TahlilYasinView activeTab={activeTab} />;
}
