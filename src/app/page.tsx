import { Studio } from "@/components/studio/Studio";
import { getShowcase } from "@/lib/showcase/feed";

// The landing page is a design file: frames on a canvas (see Studio.tsx).
// The "After hours" row is ordered and extended by the showcase feed: repos
// of mine that carry a showcase.json (see lib/showcase). Refreshed daily, or
// on demand through /api/revalidate-showcase.
// The previous scrolling layout is still at /classic for comparison.
export const revalidate = 86400;

export default async function Home() {
  const feed = await getShowcase();
  return <Studio feed={feed} />;
}
