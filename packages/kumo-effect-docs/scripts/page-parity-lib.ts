// The checks behind page-parity: canonical <body> DOM, hydration settling and
// a line diff. Shared with the Vitest parity suite (packages/kumo-parity/test/docs.ts).
import type { Page } from "playwright";

// Unwraps framework containers and drops what isn't rendered content.
export const canonicalBody = () => {
  const ids = new Map<string, string>();
  const idLike = new Set([
    "id",
    "aria-describedby",
    "aria-labelledby",
    "aria-controls",
    "for",
    // Flow's generated node ids.
    "data-node-id",
    "data-testid",
    "data-id",
    // ArtifactsView: React fills it from `useId`, Effect UI from a scoped key.
    "data-artifacts-view",
  ]);
  const generated = (value: string) =>
    value.startsWith("base-ui-") || /[:_]/.test(value);
  const mapId = (v: string) =>
    ids.get(v) ?? (ids.set(v, `id${ids.size}`), `id${ids.size - 1}`);
  const unwrap = new Set(["ASTRO-ISLAND", "ASTRO-SLOT"]);
  // Attributes Effect UI and its kit write to find their own elements, as in dom-parity.
  const kitWiring = new Set([
    "data-eui",
    "data-tooltip-trigger",
    "data-dialog-trigger",
    "data-menu-trigger",
    "data-select-value",
  ]);
  const lines: string[] = [];
  // Adjacent text nodes read as one, since React splits text at each JSX
  // expression and Effect UI joins it.
  const walkChildren = (node: Node, depth: number) => {
    let text = "";
    const flush = () => {
      const trimmed = text.replace(/\s+/g, " ").trim();
      if (trimmed) lines.push(`${"  ".repeat(depth)}"${trimmed}"`);
      text = "";
    };
    node.childNodes.forEach((c) => {
      if (c.nodeType === 3) text += c.textContent;
      // React's SSR separates text with `<!-- -->`.
      else if (c.nodeType === 8) return;
      else {
        flush();
        walk(c, depth);
      }
    });
    flush();
  };
  const walk = (node: Node, depth: number) => {
    if (node.nodeType === 3) {
      // Effect UI merges adjacent text, React SSR splits it with `<!-- -->`: read a run as one node.
      let prev = node.previousSibling;
      while (prev?.nodeType === 8) prev = prev.previousSibling;
      if (prev?.nodeType === 3) return;
      let run = "";
      for (let n: Node | null = node; n && n.nodeType !== 1; n = n.nextSibling)
        if (n.nodeType === 3) run += n.textContent;
      const text = run.replace(/\s+/g, " ");
      if (text.trim()) lines.push(`${"  ".repeat(depth)}"${text.trim()}"`);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (
      ["SCRIPT", "STYLE", "LINK", "TEMPLATE", "ASTRO-DEV-TOOLBAR"].includes(
        el.tagName,
      )
    )
      return;
    // An empty toast viewport: Base UI mounts it on <body> once per provider
    // that hydrated, Effect UI in place for every provider. Shown toasts
    // still compare.
    if (
      el.hasAttribute("data-base-ui-portal") &&
      el.querySelector('[role="region"][aria-label="Notifications"]') &&
      !el.querySelector('[role="region"] > :not([aria-live])')
    )
      return;
    // BrowserRouter's route announcer; Astro's ClientRouter adds its own only after a navigation.
    if (
      el.parentElement === document.body &&
      el.getAttribute("aria-live") === "polite"
    )
      return;
    if (
      unwrap.has(el.tagName) ||
      // Overlays wrap trigger and portal in a `display: contents` span,
      // which kumo-effect's dom-parity unwraps too.
      el.hasAttribute("data-kumo-fragment") ||
      (el.id === "app" && el.getAttribute("style") === "display: contents")
    ) {
      walkChildren(el, depth);
      return;
    }
    const attrs = [...el.attributes]
      .filter(
        (a) =>
          !a.name.startsWith("data-astro") &&
          !a.name.startsWith("data-combobox-") &&
          !a.name.startsWith("data-scroll-area-") &&
          !kitWiring.has(a.name) &&
          !(el instanceof HTMLOptionElement && a.name === "selected"),
      )
      .map((a) => {
        let value = a.value;
        // React writes styles through the CSSOM, which normalizes values
        // (`#f6821f` → `rgb(246, 130, 31)`, `59.7%` → `0.597`); Effect UI
        // writes the attribute as is. Read both back through the CSSOM.
        if (a.name === "style" && el instanceof HTMLElement && el.style.cssText)
          value = el.style.cssText;
        if (a.name === "style")
          value = value.replace(/\s*([:;,])\s*/g, "$1").replace(/;$/, "");
        // React writes `border: 0px` through the CSSOM; Effect UI writes `0`.
        if (a.name === "style")
          value = value.replace(/([: ])0(?=[ ;]|$)/g, "$10px");
        // ECharts numbers instances in init order, which follows hydration.
        if (a.name === "_echarts_instance_") value = "*";
        // SkeletonLine picks a random width and timing on each render.
        if (a.name === "style")
          value = value.replace(
            /(--skeleton-width|--shimmer-duration|--shimmer-delay):[^;]*/g,
            "$1:*",
          );
        // ScrollArea: the kit hides the native scrollbar inline, Base UI with
        // a class; both write their measurements in their own order. React
        // writes styles through the CSSOM, which rounds float noise.
        if (a.name === "style")
          value = value
            .split(";")
            .filter((d) => d !== "scrollbar-width:none")
            .map((d) =>
              d
                .replace(/\d+\.\d{6,}/g, (n) => String(+Number(n).toFixed(4)))
                .replace(/var\((--scroll-area-[a-z-]+),0px\)/g, "var($1)"),
            )
            .sort()
            .join(";");
        if (a.name === "class")
          value = value
            .trim()
            .replace(/\s+/g, " ")
            .replace(/\s*\bbase-ui-disable-scrollbar\b/, "");
        // Base UI's ScrollArea suffixes its id.
        if (a.name === "data-id")
          value = value.replace(/-(viewport|scrollbar)$/, "");
        // A bare number attribute (GlobeMap's `cy`, `opacity`) carries float
        // noise in its last digits, as style values do.
        if (/^-?\d+\.\d{6,}$/.test(value))
          value = String(+Number(value).toFixed(4));
        // SVG references (`clip-path="url(#id)"`) point at generated ids too, as in dom-parity.
        value = value.replace(/url\(#([^)]+)\)/g, (ref, id: string) =>
          generated(id) ? `url(#${mapId(id)})` : ref,
        );
        if (idLike.has(a.name) && generated(value))
          value = value.split(" ").map(mapId).join(" ");
        return `${a.name}="${value}"`;
      });
    // React sets an option's `selected` property; Effect UI writes the attribute.
    if (el instanceof HTMLOptionElement && el.selected)
      attrs.push('selected=""');
    attrs.sort();
    lines.push(
      `${"  ".repeat(depth)}<${el.tagName.toLowerCase()} ${attrs.join(" ")}>`,
    );
    walkChildren(el, depth + 1);
  };
  walk(document.body, 0);
  return lines.join("\n");
};

/**
 * Where an Effect-only element (`data-parity-skip`, see `effectOnly` in
 * src/lib/highlight.ts) sits: the id of the nearest heading before it, its
 * tag and class, and how many elements with that tag and class come between
 * the heading and it. Runs in the Effect page.
 */
export interface EffectOnlyAnchor {
  readonly heading: string | null;
  readonly signature: string;
  readonly nth: number;
}

export const effectOnlyAnchors = (): EffectOnlyAnchor[] => {
  const signature = (el: Element) =>
    `${el.tagName} ${(el.getAttribute("class") ?? "").trim().replace(/\s+/g, " ")}`;
  const all = [...document.querySelectorAll("*")];
  return [...document.querySelectorAll("[data-parity-skip]")].map((el) => {
    const at = all.indexOf(el);
    let start = 0;
    let heading: string | null = null;
    for (let i = at - 1; i >= 0; i--) {
      const candidate = all[i]!;
      if (/^H[1-6]$/.test(candidate.tagName) && candidate.id) {
        heading = candidate.id;
        start = i + 1;
        break;
      }
    }
    const sig = signature(el);
    let nth = 0;
    for (let i = start; i < at; i++) if (signature(all[i]!) === sig) nth++;
    return { heading, signature: sig, nth };
  });
};

/**
 * Empties the elements at `anchors` (from the Effect page's
 * `effectOnlyAnchors`), on both sites, so content written for Effect UI on
 * purpose (code samples, props tables, prose) isn't counted as a difference.
 * Each element stays, empty, so the layout around it still compares. Returns
 * the anchors it couldn't find.
 */
export const blankEffectOnly = (
  anchors: ReadonlyArray<EffectOnlyAnchor>,
): EffectOnlyAnchor[] => {
  const signature = (el: Element) =>
    `${el.tagName} ${(el.getAttribute("class") ?? "").trim().replace(/\s+/g, " ")}`;
  const all = [...document.querySelectorAll("*")];
  const missing: EffectOnlyAnchor[] = [];
  const found = anchors.flatMap((anchor) => {
    let i = 0;
    if (anchor.heading !== null) {
      i = all.findIndex(
        (el) => /^H[1-6]$/.test(el.tagName) && el.id === anchor.heading,
      );
      if (i < 0) {
        missing.push(anchor);
        return [];
      }
      i++;
    }
    // Only within the anchor's section: a section with fewer such elements
    // on kumo-ui.com reports the anchor as unmatched instead of taking one
    // from a later section.
    let nth = anchor.nth;
    for (; i < all.length; i++) {
      const el = all[i]!;
      if (/^H[1-6]$/.test(el.tagName) && el.id) break;
      if (signature(el) === anchor.signature && nth-- === 0) return [el];
    }
    missing.push(anchor);
    return [];
  });
  for (const el of found) {
    el.replaceChildren();
    el.removeAttribute("data-parity-skip");
  }
  return missing;
};

/** `blankEffectOnly` on both pages, with the anchors of the Effect page `effect`. */
export const blankEffectOnlyPages = async (astro: Page, effect: Page) => {
  const anchors = await effect.evaluate(effectOnlyAnchors);
  if (anchors.length === 0) return [];
  const [missing] = await Promise.all([
    astro.evaluate(blankEffectOnly, anchors),
    effect.evaluate(blankEffectOnly, anchors),
  ]);
  return missing;
};

export const settle = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  // Hydrated: the theme toggle has left its "Select theme" placeholder.
  await page
    .waitForFunction(
      () => !document.querySelector('button[aria-label="Select theme"]'),
      undefined,
      { timeout: 60_000 },
    )
    .catch(() => undefined);
  // Astro hydrates `client:visible` demos as they scroll into view, and
  // some (CodeHighlighted) render differently once hydrated.
  await page.evaluate(async () => {
    // A chart container stays empty until its island hydrates and ECharts
    // mounts: park on each one, capped, as `open()` parks on Astro islands.
    const deadline = performance.now() + 15_000;
    for (const slot of document.querySelectorAll(
      'div.w-full[style*="height"]:empty, div.w-full[style*="aspect-ratio"]:empty',
    )) {
      if (performance.now() > deadline) break;
      slot.scrollIntoView({ block: "center" });
      const start = performance.now();
      while (!slot.firstChild && performance.now() - start < 3_000)
        await new Promise((resolve) => setTimeout(resolve, 50));
    }
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      // Two frames, so IntersectionObserver runs at this position even when
      // hydration keeps the main thread busy (Effect's OnScreen chart islands).
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    // Back up in half-screen steps rather than jumping: the table of contents
    // keeps the last heading it saw, so when no heading is in view at the top
    // both sites end on the first heading below the fold.
    for (let y = window.scrollY; y > 0; y -= window.innerHeight / 2) {
      window.scrollTo(0, y);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);
  // Scrolling lays out text that may start a font load after the first
  // `fonts.ready`; Flow re-measures its nodes in a frame once it lands.
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 2; i++)
      await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  // Scrolling back to the top hides the sticky header title with a 200 ms
  // fade that can still be running here; light 1440 only passed because its
  // DOM compare ran first.
  await page
    .waitForFunction(
      () =>
        !document
          .getAnimations()
          .some((a) => a instanceof CSSTransition && a.playState === "running"),
      undefined,
      { timeout: 5_000 },
    )
    .catch(() => undefined);
  // Playwright's `animations: "disabled"` skips SMIL, so Loader spinners
  // would differ by load time.
  await page.evaluate(() =>
    document.querySelectorAll("svg").forEach((svg) => {
      svg.pauseAnimations();
      svg.setCurrentTime(0);
    }),
  );
};

/**
 * The instant both docs sites see. The browser clock is set to it below; the
 * Effect docs server reads it from `KUMO_DOCS_NOW` for server-rendered dates.
 */
export const PARITY_NOW = "2026-01-15T12:00:00.000Z";

export const open = async (page: Page, url: string, theme: string) => {
  await page.addInitScript(
    (theme) => localStorage.setItem("theme", theme),
    theme,
  );
  // tsx (esbuild keepNames) wraps functions passed to `evaluate` in `__name`.
  await page.addInitScript("window.__name = (f) => f");
  // Chart demos build their data from `Date.now()` and `Math.random()`:
  // one fixed clock and one seeded sequence give both sites the same data.
  await page.clock.setFixedTime(PARITY_NOW);
  await page.addInitScript(() => {
    // GlobeMap's autoRotate turns by the rAF timestamp's delta, so its angle
    // would follow how long each page ran: frozen time, as the component
    // suite does (cc49f116).
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => raf(() => callback(0));
    // Chart demos draw their data from `Math.random()`. React, Astro and
    // ECharts draw some of their own in between, in their own order, so each
    // chart demo file (both sites keep them in `demos/Chart/<Name>`) draws
    // from its own sequence, and everything else from a shared one.
    const seeds = new Map<string, number>();
    const chartDemo = (frames: string) =>
      /\/demos\/Chart\/([\w-]+)\.tsx?\b/.exec(frames)?.[1];
    Math.random = () => {
      const [, , caller = ""] = (new Error().stack ?? "").split("\n");
      const key = chartDemo(caller) ?? "";
      const seed = ((seeds.get(key) ?? 1) * 16807) % 2147483647;
      seeds.set(key, seed);
      return (seed - 1) / 2147483646;
    };
    // A chart demo reads `Date.now()` and then draws, so its sequence restarts
    // at each of its clock reads: every series gets the same data. The waits
    // below time themselves with `performance.now()`, and Astro's hydration
    // reads the clock between islands; neither restarts anything.
    const now = Date.now.bind(Date);
    Date.now = () => {
      const key = chartDemo(new Error().stack ?? "");
      // The shared sequence restarts too, for helpers a demo draws through.
      if (key !== undefined) seeds.set(key, 1).set("", 1);
      return now();
    };
  });
  await page.goto(url, { waitUntil: "load", timeout: 180_000 });
  // Astro hydrates `client:visible` demos once they scroll into view.
  await page.evaluate(async () => {
    for (const island of document.querySelectorAll(
      "astro-island[client='visible']",
    )) {
      (island.firstElementChild ?? island).scrollIntoView();
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    scrollTo(0, 0);
  });
  // On a loaded machine an island scrolled past too fast can miss its
  // IntersectionObserver, so park on each one still unhydrated.
  const hydrated = await page.evaluate(async () => {
    const deadline = performance.now() + 60_000;
    for (;;) {
      const pending = document.querySelector<HTMLElement>(
        "astro-island[client='visible'][ssr]",
      );
      if (!pending) return true;
      if (performance.now() > deadline) return false;
      (pending.firstElementChild ?? pending).scrollIntoView({
        block: "center",
      });
      const start = performance.now();
      while (pending.hasAttribute("ssr") && performance.now() - start < 5_000)
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  await page.evaluate(() => scrollTo(0, 0));
  // `astro dev` pins its toolbar to the viewport's bottom; the DOM compare
  // skips it, and the screenshots must too.
  await page.addStyleTag({
    content: "astro-dev-toolbar { display: none !important; }",
  });
  if (!hydrated)
    console.warn(`${url}: some client:visible demos never hydrated`);
  await settle(page);
};

/** Line diff on the longest common subsequence, so one extra line doesn't shift the rest. */
export const diffLines = (a: string, b: string) => {
  const al = a.split("\n");
  const bl = b.split("\n");
  const n = al.length;
  const m = bl.length;
  const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i]![j] =
        al[i] === bl[j]
          ? lcs[i + 1]![j + 1]! + 1
          : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  const lines: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && al[i] === bl[j]) {
      i++;
      j++;
    } else if (j < m && (i === n || lcs[i]![j + 1]! >= lcs[i + 1]![j]!)) {
      lines.push(`${j}\n  + effect: ${bl[j++]}`);
    } else {
      lines.push(`${i}\n  - astro:  ${al[i++]}`);
    }
  }
  return lines;
};
