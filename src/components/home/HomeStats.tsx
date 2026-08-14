import { getPublicCatalog } from "@/lib/data/public";
import { HomeStatsBoard } from "@/components/home/HomeStatsBoard";

export async function HomeStats() {
  const { stats } = await getPublicCatalog();
  if (!stats.length) return null;
  return <HomeStatsBoard items={stats} />;
}
