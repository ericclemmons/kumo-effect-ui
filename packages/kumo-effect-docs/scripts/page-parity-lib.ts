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
  // A full-page screenshot grows the viewport to the page's height, which
  // relayouts the page and briefly reports the page header as out of view:
  // the sticky title starts fading in mid-capture. Grow it here instead, so
  // the observers and the fade settle before anything is captured.
  const viewport = page.viewportSize();
  if (viewport)
    for (let i = 0; i < 3; i++) {
      const height = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      if (height <= (page.viewportSize()?.height ?? 0)) break;
      await page.setViewportSize({ width: viewport.width, height });
      await page.evaluate(async () => {
        for (let i = 0; i < 2; i++)
          await new Promise((resolve) => requestAnimationFrame(resolve));
        await new Promise((resolve) => setTimeout(resolve, 300));
      });
    }
  // Scrolling back to the top hides the sticky header title with a 200 ms
  // fade that can still be running here.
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
    let seed = 1;
    Math.random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    // Chart demos read `Date.now()` and then draw their randoms. React, Astro
    // and ECharts draw some of their own in between, in their own order, so
    // restart the sequence at each clock read: every series gets the same data.
    // The waits below time themselves with `performance.now()` so they don't reset it.
    // Only the chart demos' reads (both sites keep them in `demos/Chart/`):
    // Astro's own hydration reads the clock between other islands.
    const now = Date.now.bind(Date);
    Date.now = () => {
      if (new Error().stack?.includes("/demos/Chart/")) seed = 1;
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
