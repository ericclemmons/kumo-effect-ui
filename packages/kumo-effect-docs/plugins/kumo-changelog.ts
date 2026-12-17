/**
 * `virtual:kumo-changelog`: `packages/kumo/CHANGELOG.md` parsed into
 * versions, as kumo-docs-astro's `changelog/[...page].astro` parses it in
 * `getStaticPaths`.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const id = "virtual:kumo-changelog";
const resolvedId = `\0${id}`;
const changelogPath = resolve(import.meta.dirname, "../../kumo/CHANGELOG.md");

type Bump = "major" | "minor" | "patch";

interface Section {
  type: Bump;
  entries: Array<{ hash: string; text: string }>;
}

// A version with both minor and patch sections is "minor".
const bumpPriority: ReadonlyArray<Bump> = ["major", "minor", "patch"];

const parse = (raw: string) => {
  const versions: Array<{ version: string; bump: Bump; sections: Section[] }> =
    [];
  let curVer: { version: string; sections: Section[] } | null = null;
  let curSec: Section | null = null;
  let curLines: string[] = [];
  let curHash = "";

  const flushEntry = () => {
    if (curSec && curHash && curLines.length > 0) {
      curSec.entries.push({
        hash: curHash,
        text: curLines.join("\n").trimEnd(),
      });
    }
    curLines = [];
    curHash = "";
  };
  const flushSection = () => {
    flushEntry();
    if (curVer && curSec && curSec.entries.length > 0) {
      curVer.sections.push(curSec);
    }
    curSec = null;
  };
  const flushVersion = () => {
    flushSection();
    if (curVer && curVer.sections.length > 0) {
      const types = new Set(curVer.sections.map((s) => s.type));
      const bump = bumpPriority.find((b) => types.has(b)) ?? "patch";
      versions.push({ ...curVer, bump });
    }
    curVer = null;
  };

  // ## version → ### Section Changes → - hash: description
  for (const line of raw.split("\n")) {
    const versionMatch = line.match(/^## (\d+\.\d+\.\d+)/);
    if (versionMatch) {
      flushVersion();
      curVer = { version: versionMatch[1]!, sections: [] };
      continue;
    }
    const sectionMatch = line.match(/^### (Major|Minor|Patch) Changes/);
    if (sectionMatch && curVer) {
      flushSection();
      curSec = { type: sectionMatch[1]!.toLowerCase() as Bump, entries: [] };
      continue;
    }
    const entryMatch = line.match(/^- ([a-f0-9]{7}): (.+)/);
    if (entryMatch && curSec) {
      flushEntry();
      curHash = entryMatch[1]!;
      curLines.push(entryMatch[2]!);
      continue;
    }
    // Continuation lines belong to the current entry (code blocks, lists, etc.)
    if (curHash && curSec) curLines.push(line);
  }
  flushVersion();
  return versions;
};

export const kumoChangelogPlugin = (): Plugin => ({
  name: "kumo-effect-docs:kumo-changelog",
  resolveId: (source) => (source === id ? resolvedId : undefined),
  async load(loaded) {
    if (loaded !== resolvedId) return;
    this.addWatchFile(changelogPath);
    const versions = parse(await readFile(changelogPath, "utf8"));
    return `export const versions = ${JSON.stringify(versions)};`;
  },
});
