import { fetchPublishedPrograms } from "@/lib/supabase";
import { PsbLandingClient } from "@/components/PsbLandingClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const programs = await fetchPublishedPrograms();
  return <PsbLandingClient programs={programs} />;
}
