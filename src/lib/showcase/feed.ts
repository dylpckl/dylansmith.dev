import { GITHUB_USER } from "@/lib/site";

import { parseShowcase, type ShowcaseEntry } from "./schema";

// Server-side loader for the showcase feed (import it from server code only):
// every repo of mine that carries a
// showcase.json (see schema.ts), newest push first.
//
// - Cached by Next's data cache and revalidated daily; POST
//   /api/revalidate-showcase refreshes it on demand (e.g. from a push webhook).
// - GITHUB_TOKEN is optional. Without it only public repos are seen and the
//   unauthenticated rate limit applies (60 requests/hour per IP, shared on
//   build hosts). With it (repo read scope) private repos are included.
// - It never throws: any failure returns what it has, and the page falls
//   back to the local frames in frames.tsx.

const API = "https://api.github.com";
export const SHOWCASE_TAG = "showcase";
const REVALIDATE_SECONDS = 60 * 60 * 24;
/** Repos checked per refresh; the list is already sorted by last push. */
const MAX_REPOS = 40;

type Repo = {
  name: string;
  fork: boolean;
  archived: boolean;
  pushed_at: string | null;
  owner: { login: string };
};

function gh(path: string, accept: string, token = process.env.GITHUB_TOKEN) {
  return fetch(`${API}${path}`, {
    headers: {
      Accept: accept,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "portfolio-showcase",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    next: { revalidate: REVALIDATE_SECONDS, tags: [SHOWCASE_TAG] },
  });
}

const PUBLIC_LIST = `/users/${GITHUB_USER}/repos?type=owner&sort=pushed&per_page=100`;
const OWNED_LIST = "/user/repos?affiliation=owner&sort=pushed&per_page=100";

/**
 * My repos, newest push first, and the token that listing worked with.
 * With a token, /user/repos includes private repos. A rejected token (expired,
 * revoked) degrades to the public listing rather than an empty feed.
 */
async function listRepos(): Promise<{ repos: Repo[]; token?: string }> {
  let token = process.env.GITHUB_TOKEN || undefined;
  let res = await gh(token ? OWNED_LIST : PUBLIC_LIST, "application/vnd.github+json", token);
  if (token && res.status === 401) {
    console.warn("[showcase] GITHUB_TOKEN was rejected; listing public repos only");
    token = undefined;
    res = await gh(PUBLIC_LIST, "application/vnd.github+json", "");
  }
  if (!res.ok) throw new Error(`list repos: ${res.status}`);
  const all = (await res.json()) as Repo[];
  const repos = all
    .filter(
      (r) =>
        !r.fork &&
        !r.archived &&
        r.owner?.login?.toLowerCase() === GITHUB_USER.toLowerCase(),
    )
    .slice(0, MAX_REPOS);
  return { repos, token };
}

async function readShowcase(repo: Repo, token?: string): Promise<ShowcaseEntry | null> {
  try {
    const res = await gh(
      `/repos/${GITHUB_USER}/${encodeURIComponent(repo.name)}/contents/showcase.json`,
      "application/vnd.github.raw+json",
      token ?? "",
    );
    // 404 is the normal case: most repos don't opt in.
    if (!res.ok) return null;
    return parseShowcase(JSON.parse(await res.text()), repo.name);
  } catch {
    return null;
  }
}

/** Showcase entries, newest push first. Empty on any failure. */
export async function getShowcase(): Promise<ShowcaseEntry[]> {
  try {
    const { repos, token } = await listRepos();
    const entries = await Promise.all(repos.map((r) => readShowcase(r, token)));
    const seen = new Set<string>();
    // `repos` is already newest-push-first; keep that order, first id wins.
    return entries.filter((e): e is ShowcaseEntry => {
      if (!e || seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    });
  } catch (err) {
    console.warn("[showcase] feed unavailable, using local frames:", err);
    return [];
  }
}
