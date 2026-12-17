// Port of kumo-docs-astro/src/pages/contributing.mdx (drafted by scripts/port-mdx.mjs).
import { highlight } from "../../lib/highlight.ts";
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "contributing",
  title: "Contributing",
  description:
    "Learn how to contribute to Kumo, from setup and workflows to PR and release guidelines. Everything you need for setup, development, quality checks, and PR process is documented here.",
  content: (d) => {
    const { h } = d;
    return [
      d.h2("Before You Start"),
      h.p.children(
        "For non-trivial changes, start with alignment before coding:",
      ),
      h.ul.children(
        h.li.children("Comment on an existing issue or open one first."),
        h.li.children("Confirm scope, API direction, and migration impact."),
        h.li.children(
          "For small fixes/docs tweaks, you can go straight to a PR.",
        ),
      ),
      h.hr,
      d.h2("1. Get Set Up Once"),
      h.p.children("From repo root:"),
      d.code(
        highlight(
          "bash",
          `pnpm install
pnpm build`,
        ),
      ),
      h.p.children("Requirements:"),
      h.ul.children(
        h.li.children("Node ", h.code("^24.12.0")),
        h.li.children("pnpm ", h.code(">=10.26.0")),
      ),
      h.p.children("Recommended local setup:"),
      h.ul.children(
        h.li.children(
          "Use a Node version manager (",
          h.code("nvm"),
          ", ",
          h.code("fnm"),
          ", etc.).",
        ),
        h.li.children(
          "Use VS Code and select the workspace TypeScript version.",
        ),
        h.li.children(
          "If dependencies changed after rebase, run ",
          h.code("pnpm install"),
          " again.",
        ),
      ),
      d.h3("Repository Access and Branching"),
      h.p.children(
        "Internal contributors normally clone and push directly to ",
        h.code("cloudflare/kumo"),
        ":",
      ),
      d.code(
        highlight(
          "bash",
          `git clone https://github.com/cloudflare/kumo.git
git switch -c <branch-name>
git push -u origin <branch-name>`,
        ),
      ),
      h.p.children(
        "If you do not have write access, contact your manager or Kumo maintainers.",
      ),
      h.hr,
      d.h2("2. Pick the Right Contribution Type"),
      h.p.children("Use this to decide where your change belongs:"),
      h.ul.children(
        h.li.children(
          h.strong.children("Component"),
          ": reusable UI primitive in ",
          h.code("packages/kumo/src/components/"),
        ),
        h.li.children(
          h.strong.children("Block"),
          ": installable composition pattern in ",
          h.code("packages/kumo/src/blocks/"),
        ),
        h.li.children(
          h.strong.children("Docs only"),
          ": docs/demo/navigation updates in ",
          h.code("packages/kumo-docs-astro/"),
        ),
      ),
      h.p.children(
        "When adding a new ",
        h.strong.children("component"),
        ", scaffold it (do not create files manually):",
      ),
      d.code(highlight("bash", `pnpm --filter @cloudflare/kumo new:component`)),
      h.hr,
      d.h2("3. Start the Dev Loop"),
      h.p.children("Run these in separate terminals:"),
      d.code(
        highlight(
          "bash",
          `# Terminal 1: watch Kumo package output
pnpm --filter @cloudflare/kumo dev

# Terminal 2: docs site
pnpm dev`,
        ),
      ),
      h.p.children(
        "This gives you a fast loop while verifying your change in the actual docs environment.",
      ),
      h.hr,
      d.h2("4. Implement the Change"),
      h.p.children("Typical internal change flow:"),
      h.ol.children(
        h.li.children(
          "Build the feature in ",
          h.code("packages/kumo/src/..."),
          ".",
        ),
        h.li.children(
          "Add or update demos in ",
          h.code("packages/kumo-docs-astro/src/components/demos/"),
          ".",
        ),
        h.li.children("Add/update tests in ", h.code("packages/kumo"), "."),
        h.li.children(
          "Add or update docs pages in ",
          h.code("packages/kumo-docs-astro/src/pages/"),
          ".",
        ),
      ),
      h.p.children(
        "If your demos should appear in registry metadata, keep demo naming exact:",
      ),
      h.ul.children(
        h.li.children("File: ", h.code("{Component}Demo.tsx")),
        h.li.children("Export names must end with ", h.code("Demo")),
      ),
      h.p.children("Implementation expectations:"),
      h.ul.children(
        h.li.children(
          "Preserve accessibility semantics and keyboard behavior.",
        ),
        h.li.children("Keep APIs focused and avoid one-off abstractions."),
        h.li.children(
          "Follow existing Kumo patterns for variants, props, and structure.",
        ),
      ),
      h.hr,
      d.h2("5. Run Validation Before PR"),
      h.p.children(
        "Run these from repo root before opening or updating your PR:",
      ),
      d.code(
        highlight(
          "bash",
          `pnpm lint
pnpm typecheck
pnpm --filter @cloudflare/kumo test`,
        ),
      ),
      h.p.children("If you changed exports/build behavior, also run:"),
      d.code(highlight("bash", `pnpm --filter @cloudflare/kumo build`)),
      h.p.children("Optional (when relevant):"),
      d.code(
        highlight(
          "bash",
          `pnpm format
pnpm --filter @cloudflare/kumo test:run`,
        ),
      ),
      h.p.children(
        "Windsurf and hooks catch additional issues, but you should still run checks locally before requesting review.",
      ),
      h.hr,
      d.h2("6. Handle Changesets Correctly"),
      h.p.children(
        "If your change touches ",
        h.code("packages/kumo/"),
        " and should ship, add a changeset:",
      ),
      d.code(highlight("bash", `pnpm changeset`)),
      h.p.children("Changeset guidance:"),
      h.ul.children(
        h.li.children(
          "Use ",
          h.code("patch"),
          " for bug fixes and low-risk improvements.",
        ),
        h.li.children(
          "Use ",
          h.code("minor"),
          " for new backward-compatible features.",
        ),
        h.li.children("Use ", h.code("major"), " only for breaking changes."),
        h.li.children("Keep the summary focused on user-visible impact."),
      ),
      h.p.children(
        "If your change is docs-only or non-releasable package work, a changeset is usually not required.",
      ),
      h.hr,
      d.h2("7. Open and Maintain the PR"),
      h.ul.children(
        h.li.children(
          "Branch from ",
          h.code("main"),
          " and push to ",
          h.code("origin"),
          ".",
        ),
        h.li.children(
          "Use PR title format: ",
          h.code("[package] short description"),
          " (example: ",
          h.code("[kumo] add meter warning variant"),
          ").",
        ),
        h.li.children(
          "Fill in the PR template with testing details and impact.",
        ),
        h.li.children(
          "After review starts, prefer follow-up commits over force-pushing rewritten history.",
        ),
      ),
      h.p.children("Git hygiene expectations:"),
      h.ul.children(
        h.li.children("Keep commit history readable before first review."),
        h.li.children(
          "After reviews begin, avoid rewriting already-reviewed commits.",
        ),
        h.li.children(
          "Add follow-up commits for feedback (",
          h.code("fixup"),
          " commits are fine).",
        ),
      ),
      h.p.children("PR review is required before merge."),
      h.hr,
      d.h2("PR Previews and Tests"),
      h.ul.children(
        h.li.children(
          "PRs publish prerelease artifacts via ",
          h.code("pkg.pr.new"),
          " links in CI comments.",
        ),
        h.li.children("Every PR should include tests for behavior changes."),
        h.li.children(
          "Most Kumo tests are Vitest-based and live under ",
          h.code("packages/kumo"),
          ".",
        ),
      ),
      h.hr,
      d.h2("Release Process (How Your Change Ships)"),
      h.ul.children(
        h.li.children("Releases are managed through Changesets."),
        h.li.children(
          "Merged changesets on ",
          h.code("main"),
          " feed the automated versioning/publish flow.",
        ),
        h.li.children(
          "If you need an urgent out-of-cadence release, contact maintainers.",
        ),
      ),
      h.hr,
      d.h2("Practical Guidelines"),
      h.ul.children(
        h.li.children(
          "Use semantic Kumo tokens and avoid raw Tailwind color classes.",
        ),
        h.li.children("Compose class names with ", h.code("cn(...)"), "."),
        h.li.children(
          "Prefer extending existing patterns over introducing one-off API designs.",
        ),
        h.li.children(
          "Include tests for behavior changes, not just rendering snapshots.",
        ),
      ),
      h.p.children("Common pitfalls to avoid:"),
      h.ul.children(
        h.li.children(
          "Do not scaffold components manually; use ",
          h.code("new:component"),
          ".",
        ),
        h.li.children(
          "Do not rely on raw Tailwind color classes (",
          h.code("bg-blue-500"),
          ", etc.).",
        ),
        h.li.children(
          "Do not skip changesets for releasable ",
          h.code("packages/kumo"),
          " changes.",
        ),
      ),
      h.hr,
      d.h2("Related Docs"),
      h.p.children(
        "Follow the ",
        h.a
          .attr(
            "href",
            "https://github.com/cloudflare/kumo/blob/main/.changeset/README.md",
          )
          .children("changeset guide"),
        " to document releasable library changes and see the ",
        h.a
          .attr(
            "href",
            "https://github.com/cloudflare/kumo/blob/main/packages/kumo/AGENTS.md",
          )
          .children("AGENTS.md"),
        " for conventions and patterns.",
      ),
    ];
  },
});
