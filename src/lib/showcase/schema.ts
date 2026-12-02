// The showcase.json contract. A repo opts into the landing page's
// "After hours" row by committing this file at its root:
//
//   {
//     "title": "Stack Up",                      required, <= 40 chars
//     "line":  "One sentence about it.",        required, <= 240 chars
//     "url":   "https://nwld.party/play/...",   required, https only
//     "kind":  "Game",                          optional, default "Project"
//     "cta":   "Play",                          optional, default "Open"
//     "tags":  ["1P", "Demo"],                  optional, <= 6, each <= 24 chars
//     "id":    "stack-up",                      optional, default: the repo name
//     "hidden": false                           optional; true keeps it off the page
//   }
//
// Everything rendered comes from this file and nothing else: no commit data,
// dates or branch names ever reach the page, so a private repo is safe to list.
// Unknown keys are ignored; an invalid file is skipped, never half-rendered.

export type ShowcaseEntry = {
  /** Frame id and hash target. Matches a local demo in frames.tsx when one exists. */
  id: string;
  title: string;
  line: string;
  url: string;
  kind: string;
  cta: string;
  tags: string[];
};

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const s = v.replace(/\s+/g, " ").trim();
  return s.length > 0 && s.length <= max ? s : null;
};

/** Lowercase letters, digits and single dashes: safe as an element id and hash. */
export const slug = (v: string): string =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

const httpsUrl = (v: unknown): string | null => {
  if (typeof v !== "string" || v.length > 300) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
};

/**
 * Validate one parsed showcase.json. Returns null when the file is invalid or
 * asks to be hidden, so callers can just filter.
 */
export function parseShowcase(raw: unknown, repoName: string): ShowcaseEntry | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (o.hidden === true) return null;

  const title = text(o.title, 40);
  const line = text(o.line, 240);
  const url = httpsUrl(o.url);
  if (!title || !line || !url) return null;

  const id = slug(typeof o.id === "string" ? o.id : repoName);
  if (!id) return null;

  const tags = Array.isArray(o.tags)
    ? o.tags
        .map((t) => text(t, 24))
        .filter((t): t is string => t !== null)
        .slice(0, 6)
    : [];

  return {
    id,
    title,
    line,
    url,
    kind: text(o.kind, 16) ?? "Project",
    cta: text(o.cta, 16) ?? "Open",
    tags,
  };
}
