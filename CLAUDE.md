# dylansmith.dev

Personal portfolio site. Single-page landing for case studies, plus a `/blog/[slug]` devlog format for long-form project timelines.

## Stack

- Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- Lucide for UI icons; brand logos served as SVGs from `public/logos/`
- Playwright MCP for visual verification during dev

## Commands

```bash
npm run dev        # http://localhost:3000
npm run lint
npx tsc --noEmit   # typecheck only (skip the next/types/* errors after deletes)
npm run build      # NOT while `npm run dev` is running — both write .next and the dev page goes unstyled
```

## Layout

```
src/
  app/
    page.tsx                  # renders <Studio> (the canvas landing page)
    classic/page.tsx          # the previous scrolling <Landing>, noindex; delete once the canvas ships
    layout.tsx                # fonts, ThemeProvider (materials), mountain photo (Slate only)
    sitemap.ts                # XML sitemap (root + /blog + each post)
    blog/
      page.tsx                # /blog index — lists all posts
      [slug]/
        page.tsx              # /blog/[slug] — single post
        opengraph-image.tsx   # auto-generated OG image (Next ImageResponse)
  components/
    studio/                   # the landing page as a design file — see "Studio (canvas landing)" below
      Studio.tsx              #   client shell: toolbar, layers, canvas + camera, properties, phone layer strip
      frames.tsx              #   ROWS / FRAMES registry: id, label, width, links, content element
      LinkFrames.tsx          #   frames with no live demo (Stack Up, bkd, Contact)
    landing/                  # frame content (and the classic composer)
      Landing.tsx             # client composer: refs + IntersectionObserver, Header + Workspace + six Frames + Footer
      Hero.tsx                # Intro frame content
      Principles.tsx          # quote + three principle cards (proof link each) + tools/skills
      Outcomes.tsx            # SmartAdvocate token-layer story: claim, TokenLayerStack, TokenCompare slider, supporting row
      Work.tsx                # case-study tiles (drag reveals); every tile ends in a link row
      Writing.tsx             # post list for the Writing frame (hidden for now; see Landing.tsx)
      SideProjects.tsx        # Projects frame: lede + three side-project cards, each with a live demo
      projects/               # side-project cards — see "Side-project cards" below
        SplitCard.tsx         #   layout shell: copy | demo, stacked below lg; all styling is the caller's
        RarebrewCard.tsx …    #   one *Card.tsx per project (its look + cursor effect) + its *Demo.tsx (next/dynamic, ssr:false)
        PhoneFrame.tsx        #   device bezel; the screen is its own scroll container
        PixelSprite.tsx       #   prompt-fighter 16×16 sprite → canvas
        fonts.ts              #   next/font instances + system stacks shared by each card and its demo
        useFinePointer.ts     #   gate for cursor effects (hovering mouse, no reduced motion)
      visuals/                # inline graphics (TokenLayerStack, TokenCompare, ScatteredFiles)
    workspace/                # the "design canvas" furniture
      Workspace.tsx           # canvas column + edge rulers
      Frame.tsx               # labeled, bordered section; chip shows live W × H
      Rulers.tsx              # TopRuler / LeftRuler (lg+ only; left one tracks scroll)
      MaterialToggle.tsx      # Slate / Paper segmented control
    bento/                    # reusable primitives (Tile, Support, BeforeAfterReveal)
    blog/                     # BlogHero, SectionCard, PostCard
    canvas/                   # Canvas + Ruler compound: dimension annotations (guidelines + px brackets) shared via React context
    Tag.tsx                   # Tag + TagGroup — the canonical chip/badge component
    TechLogo.tsx              # mask-based brand SVG with hover-colorize via per-element --brand var
    ThemeProvider.tsx         # next-themes wrapper writing data-material on <html>
    Header.tsx                # panel-styled sidebar nav (desktop) / top strip (mobile); takes activeSection + sections
    Footer.tsx                # full-bleed panel footer; inner column mirrors the canvas offsets so it aligns with the frames
  content/
    blog/<slug>.md            # one MD file per post — frontmatter + prose
  lib/
    blog/                     # types, post loader (gray-matter), body parser
    site.ts                   # RESUME_PATH, EMAIL, SECTIONS (frame ids + labels) — shared by Header, Hero, Landing, Footer, SocialLink
    demos/<project>/          # vendored code + dated data snapshots the demos run on (each has a README on refreshing)
public/
  case-studies/<slug>/legacy.png + refreshed.png   # before/after pairs
  blog/<slug>/<section-id>.png                     # per-section screenshots
  logos/<simple-icons-name>.svg                    # CC0 brand SVGs
```

## Studio (canvas landing)

`/` is a design file: frames in rows (**Intro**: Intro, Principles, Contact · **After hours**: Stack Up, rarebrew.gg, prompt fighter, crosscheck, bkd · **Day job**: SmartAdvocate, MDS). One DOM serves both layouts.

- **lg and up:** a pannable, zoomable canvas. `Studio.tsx` measures frame heights, lays rows out left to right, and moves a camera (`scale() translate()` on the world). Clicking a frame or its layer flies to it and writes `#id`; drag or wheel pans; ctrl/⌘ + wheel zooms at the cursor.
- **Below lg:** the same frames in one column with native scroll, a sticky top bar and a layer strip pinned to the bottom (scroll-spy picks the active chip).
- **Positions are CSS variables** (`--x`, `--y`, `--w`, `--cam`) consumed by `lg:` utilities, so the server render and the phone layout need no JS. Don't move them into inline `left`/`top`.
- **Only the selected frame is live.** The others are `inert` under a "Go to …" button, so dragging the canvas never fights with a demo. A pointerdown inside the selected frame never pans; wheel inside it goes to its own scroll containers (the phone screens) first.
- **Frame content is created once at module scope** in `frames.tsx`. Camera state changes re-render the shell only, which is what keeps the demos' autoplay and cursor effects from restarting. Don't build content elements inside `Studio`'s render.
- **Adding a frame:** add an entry to `BASE_ROWS` (width in px; `bare: true` if the content brings its own surface, like the side-project cards). Layers, the phone strip, hash links and the layout all derive from it.
- Frame widths are fixed px on the canvas, and content still uses viewport breakpoints, so a frame must be wide enough for its `lg:` layout (the side-project cards need ~1180).

### Showcase feed (`src/lib/showcase/`)

The "After hours" row is ordered and extended by a feed: any repo of mine with a `showcase.json` at its root (contract and validator in `schema.ts`: `title`, `line`, `url` required; `kind`, `cta`, `tags`, `id`, `hidden` optional).

- `feed.ts` (server only) lists my repos through the GitHub API, newest push first, and reads each one's `showcase.json`. `app/page.tsx` passes the result to `<Studio feed>`; `buildRows(feed)` in `frames.tsx` merges it.
- **Merge rules:** the feed sets the order. An entry whose `id` matches an authored frame (`rarebrew`, `prompt-fighter`, `crosscheck`, `stack-up`, `bkd`) keeps that frame and its hand-written copy; the feed only moves it. An entry with no authored frame renders as a generic `ShowcaseFrame`. Authored frames the feed doesn't mention follow in written order, so an empty or failed feed renders the authored row unchanged.
- `id` defaults to the repo name, so a repo named differently from its frame needs it set (`rare-brew` → `"id": "rarebrew"`).
- **Only `showcase.json` fields are rendered.** Push dates are used for ordering on the server and never sent to the page; don't add dates, SHAs or branch names to the entry type.
- **Env:** `GITHUB_TOKEN` (optional; needed for private repos and to avoid the shared unauthenticated rate limit) and `SHOWCASE_REVALIDATE_SECRET` (optional; enables `POST /api/revalidate-showcase` with `Authorization: Bearer <secret>`). Otherwise the feed revalidates daily.
- To give a feed project a live demo, add an authored frame with the same `id` to `BASE_ROWS`.

Section flow on the classic landing page (`/classic`): **Intro → Principles → Outcomes → Work → Projects**, each a `Frame`, then the footer (Writing is hidden for now). Principles are three short cards with an "in practice" proof link each. Outcomes is the SmartAdvocate legacy-modernization story (token-layer diagram + before/after slider with token pins); Work is the two MDS case-study tiles; Projects is the side-project cards. (Folding Outcomes into Principles was tried and rejected as too crowded.)

- **Outcomes copy uses verified facts only** (every screen, one CSS token system, WCAG AA contrast, no regressions, no rewrite, 100+ pages of docs; migrations 3 months → 2 weeks). It's a skin over ASP.NET/DevExpress, not a design system other teams adopted — don't claim adoption, "2 design systems", or "60%".

## Materials (theming)

Two materials share one layout: **Slate** (dark, default) and **Paper** (light notebook). `next-themes` writes `data-material="slate|paper"` on `<html>` (persisted under `material`). Tokens are RGB triplets in `globals.css`, exposed to Tailwind as semantic colors: `paper`, `ink`/`ink-2`/`ink-3`/`ink-4`, `line`, `frame`, `accent`/`accent-ink`, `warm`, `panel` + `panel-ink`/`panel-ink-2`/`panel-ink-3`/`panel-accent` (text and accent ON the panel, which is graphite in Paper), `surface`/`surface-2`, `grid`, `ruler`, `lav`. All support alpha (`bg-accent/20`). Paper follows a 60/30/10 split: paper stock, graphite (panel, rulers, borders, grid), teal.

- **Use the semantic tokens, not `slate-*`/`teal-*`, in anything the landing page renders.** Literal palette classes only survive where the color is content (e.g. the teal token strip in `MiniTokenStrip`).
- **Blog pages are pinned to Slate** via `data-material="slate"` on their wrapper until they're rethemed. The material toggle only renders when `Header` receives `sections`.
- **Fills:** `bg-card` (tiles, quote), `bg-card-strong` (tile hover), `bg-frame-fill` (Frame background) are translucent over the photo in Slate and solid in Paper. Use these for any surface, not `bg-surface/NN`, so Paper stays readable over the graph grid.
- The mountain photo and the veil gradient are Slate-only (`.ws-photo`, `.ws-veil`); the grid layer (`.ws-grid`) is dots in Slate and graph paper in Paper.

## Conventions

- **Tags/chips:** always use [`Tag`](src/components/Tag.tsx) (`intent: default|teal|orange`, `size: xs|sm|md`, `variant: solid|tinted`) and `TagGroup` for arrays. Don't add new inline tag styles.
- **Tile:** [`Tile`](src/components/bento/Tile.tsx) takes optional `label`, `labelIcon`, `tags`, plus a discriminated variant (`href`, `onClickModal`, or `decorative`). Header collapses entirely when neither label nor tags are passed. Use `decorative` for non-clickable tiles.
- **Brand logos:** drop SVGs from [simpleicons.org](https://simpleicons.org) (CC0) into `public/logos/` named with the simple-icons slug (e.g. `nextdotjs.svg`). Render via `<TechLogo name="..." label="..." brandColor="#XXXXXX" />`. Default render is monochrome `currentColor`; brand color shows on hover.
- **Frames:** every landing section is `<Frame id label sectionRef>` from `@/components/workspace/Frame`. `Landing.tsx` owns the refs and the `IntersectionObserver` (band-based `rootMargin`, so the top of the page reads as Intro). Section components (`Hero`, `Principles`, `Work`, `Writing`) render content only; no section wrappers, no `VerticalText`/`SectionLabel`.
- **Rulers are furniture.** `TopRuler`/`LeftRuler` are `aria-hidden`, desktop-only, and purely decorative. Don't hang behavior on them.
- **Dimension annotations:** use `<Canvas>` + `<Ruler>` from `@/components/canvas`. `Canvas` provides the coordinate space guidelines extend across; `Ruler` wraps the annotated element and exposes `Ruler.Guideline` (dashed alignment line, requires `Canvas` ancestor) and `Ruler.Target` (px bracket). Both share dims via React context — no prop drilling.
- **Side-project cards** (rarebrew.gg, prompt fighter, crosscheck) in the Projects frame. Design record: `docs/superpowers/specs/2026-10-07-side-project-cards-design.md`.
  - `src/lib/demos/<project>/` holds files copied verbatim from that project's repo (only import paths touched) plus dated data snapshots — prompt-fighter and crosscheck run their real code; rarebrew is a UI recreation over a data snapshot. Refresh by re-copying, not by editing in place.
  - Each card dresses in its project's own language (rarebrew: dark/gold, Space Grotesk; prompt fighter: arcade cabinet, pixel font, scanlines; crosscheck: newsprint, letter tiles). They are content, so they're exempt from the semantic-token rule and look the same in both materials.
  - **Cursor effects** are mouse-only (`useFinePointer`), live behind the card content so the demo's opaque panels cover them, and must never re-render the demo: drive them with CSS variables (rarebrew parallax) or memoize the demo element (`useMemo(() => <Demo />, [])`).
  - **Autoplay** runs once when a demo scrolls into view (deal-in + card tour / build a fighter / type a clue), cancels on *any* input inside the demo (pointer, key, wheel, focus), and under `prefers-reduced-motion` the demo just starts in its finished state.
  - **No layout shift.** A demo's height may not change while it runs: reserve space (fixed-height logs and reveal areas, always-rendered meters, Build/Arena share one grid cell).
  - **Data is snapshotted, not fetched** — except crosscheck's Datamuse call, which only fires once the phone is on screen. prompt-fighter players' prompts are private in the app: only the seed-pool prompts I wrote (`seeds.ts`) may appear.
  - Cards sit inside a Frame's padding, so they're ~50px narrower than the column on phones: check titles at 320px.
- **BeforeAfterReveal:** the drag handle accepts `initial` (0–100). Vary it across tiles for visual interest (current values: 75/62/32). Pair with `<Image fill object-cover>` inside a fixed-height container.

## Design Requirements

- **This site must be responsive.** All layouts, components, and spacing must work across mobile, tablet, and desktop. Use Tailwind responsive prefixes (`sm:`, `md:`, `lg:`) whenever creating separate elements or adjusting spacing. Never hardcode pixel widths or layouts that break on small screens.

## Blog (`/blog/[slug]`)

Feature-focused project writeups. Each post is a handful of specific features and design decisions — not a timeline, not a postmortem. Distinct from the `Work.tsx` case-study tiles: tiles are the curated marketing presentation; blog posts go deep on individual cuts.

- **One post per project.** Lives at `src/content/blog/<slug>.md`. Frontmatter holds structured data (sections, hero stats, tags); body is prose with `## headings` matching `sections[].id` (slugified).
- **Sections, not chapters.** Each `section` has a `category` (e.g., "Mobile UX", "Architecture", "Domain modeling"), a `title`, and prose. They're not chronological — order them however reads best.
- **No git artifacts in served HTML.** Posts never render raw SHAs, real commit dates, or branch names. When a target repo is private, those live only in `.blog-data/<slug>.private.json` (gitignored, never imported by the Next app). The boundary is physical: the loader at `src/lib/blog/posts.ts` has no code path that reads `.blog-data/`.
- **Voice:** first-person Dylan. Personal, opinionated, no marketing puff.
- **Adding a new post:** drop a `.md` file into `src/content/blog/`, screenshots into `public/blog/<slug>/<section-id>.png`. Loader handles the rest — sitemap, OG image, route params all derive from the file's presence. Screenshots that don't exist on disk are silently dropped from the rendered section (no broken images).
- **Extraction skills (planned):** `/blog-draft` (proposes section titles + drafts prose from a target repo) and `/blog-capture` (captures screenshots from prior commits). Both are Claude Code skills, not npm scripts.

## Things NOT to do

- **Don't recreate `/work/<slug>/page.tsx` case-study pages.** They were deleted on purpose — see `.claude/projects/.../memory/case_studies_deprecated.md`. Tiles in `Work.tsx` are the full marketing presentation. The blog (`/blog/<slug>`) is a different artifact — feature-focused project notes, not a curated case study — and is the right place to link out to.
- Don't add inline tag/badge spans — use `Tag`.
- Don't suggest installing `@svgr/webpack` for the brand logos — `TechLogo`'s mask-image trick covers the use case without a build dep.
- Don't put SHAs, real commit dates, or branch names in any file under `src/content/blog/` or `src/lib/blog/` — those ride along into the static HTML and leak private-repo metadata.
- **Don't invent facts in copy** — status pills ("Live", "Active"), stats, or claims about a project that aren't verified. They were removed as hallucinations once already.
- Don't put `mix-blend-mode` inside a wrapper that has `opacity`, `z-index`, or `isolate` — the blend isolates against nothing and renders as a flat wash (why the foil sheen and two spotlight attempts failed).

## Visual verification

Playwright MCP tools work against the dev server (must be running on :3000). Repo-root `*.png` files are gitignored (`/*.png`) so screenshots from a verification pass don't pollute the tree.
