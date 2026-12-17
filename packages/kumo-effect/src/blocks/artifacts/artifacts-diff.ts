// Port of @cloudflare/kumo's artifacts-diff.tsx. The engine is copied as it
// is. React's `DiffView` context becomes the optional `renderDiff` argument,
// and `ArtifactsDiffList`'s imperative handle becomes its `request` prop.
import { Effect, Queue, Schema, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, Mount, Query, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { type HastNode, highlightToHast } from "../../code/highlighter.ts";
import { Badge } from "../../components/badge/badge.ts";
import { Button } from "../../components/button/button.ts";
import { DropdownMenu } from "../../components/dropdown/dropdown.ts";
import { tooltipTrigger } from "../../components/tooltip/tooltip.ts";
import { Icon } from "../../icons/icon.ts";
import { ArrowLineDownIcon } from "../../icons/phosphor/ArrowLineDown.ts";
import { ArrowLineUpIcon } from "../../icons/phosphor/ArrowLineUp.ts";
import { ArrowsOutLineVerticalIcon } from "../../icons/phosphor/ArrowsOutLineVertical.ts";
import { CaretDownIcon } from "../../icons/phosphor/CaretDown.ts";
import { CaretRightIcon } from "../../icons/phosphor/CaretRight.ts";
import { DotsThreeIcon } from "../../icons/phosphor/DotsThree.ts";
import { cn } from "../../utils/cn.ts";
import { codeLanguage, MAX_LINES } from "./artifacts-code.ts";
import { ArtifactsFileIcon } from "./artifacts-file-icon.ts";
import {
  ARTIFACTS_DEFAULT_LABELS,
  type ArtifactsLabels,
} from "./artifacts-labels.ts";
import type {
  ArtifactsDiffFile,
  ArtifactsDiffMode,
  ArtifactsDiffStats,
  ArtifactsPreview,
  ArtifactsRender,
  ArtifactsRenderDiffInput,
} from "./artifacts-types.ts";
import { baseName } from "./artifacts-utils.ts";
import {
  ArtifactsFileLabel,
  scrollElementIntoContainer,
} from "./artifacts-shared.ts";
import { FileTree } from "./file-tree.ts";

// =============================================================================
// Engine: patch parsing, line diffs and word diffs. Pure, so tests and
// benchmarks can call it without React.
// =============================================================================

/** Changed spans longer than this on either side show as removed and re-added lines. */
export const MAX_DIFF_LINES = 5000;
/** Most similarity checks when pairing removed and added lines, and most token pairs in a word diff. */
export const MAX_ALIGNMENT_COMPARISONS = 4096;
/** Lines longer than this skip word diffs and highlighting (minified bundles). */
export const MAX_DIFF_LINE_LENGTH = 1000;
// Lines split from a patch this large are copied so they don't keep the whole
// patch string alive in the JS heap after it is dropped.
const DETACH_PATCH_LENGTH = 1_048_576;
// Myers work units before computeFileDiff gives up and shows a coarse diff.
const LINE_DIFF_BUDGET = 8_000_000;

export type DiffLineType = "context" | "add" | "del";

export interface DiffLine {
  type: DiffLineType;
  text: string;
  /** 1-based line number before the change; `null` for added lines. */
  oldNumber: number | null;
  /** 1-based line number after the change; `null` for removed lines. */
  newNumber: number | null;
  /** The file ends on this line without a newline. */
  noNewline?: boolean;
}

export interface DiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  /** The text after the second `@@`, often the enclosing function. */
  heading: string;
  lines: DiffLine[];
}

export interface ParsedFileDiff {
  /** The path before the change; `null` when the file was added. */
  oldPath: string | null;
  /** The path after the change; `null` when the file was deleted. */
  newPath: string | null;
  path: string;
  status: ArtifactsDiffFile["status"];
  oldMode?: string | undefined;
  newMode?: string | undefined;
  binary: boolean;
  hunks: DiffHunk[];
  additions: number;
  deletions: number;
  /** The span was too large to diff exactly and shows as removed and re-added lines. */
  approximate?: boolean | undefined;
}

/** A `[start, end)` range of UTF-16 offsets in a line. */
export type DiffRange = readonly [start: number, end: number];

export interface WordDiffRanges {
  oldRanges: DiffRange[];
  newRanges: DiffRange[];
}

// V8 keeps a sliced string's parent alive. Concatenating first makes a fresh
// flat string, so the slice only holds this line.
const detach = (value: string) => (" " + value).slice(1);
const keep = (value: string) => value;

const HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@ ?(.*)$/;

/** Git's C-style quoting: `"caf\303\251.txt"` is UTF-8 octal escapes. */
function unquoteGitPath(value: string): string {
  if (value.length < 2 || !value.startsWith('"') || !value.endsWith('"')) {
    return value;
  }
  const bytes: number[] = [];
  const encoder = new TextEncoder();
  const escapes: Record<string, number> = {
    a: 7,
    b: 8,
    t: 9,
    n: 10,
    v: 11,
    f: 12,
    r: 13,
    '"': 34,
    "\\": 92,
  };
  for (let i = 1; i < value.length - 1; i++) {
    const char = value[i]!;
    if (char !== "\\") {
      bytes.push(...encoder.encode(char));
      continue;
    }
    const next = value[++i] ?? "";
    const octal = /^[0-7]{3}/.exec(value.slice(i, i + 3));
    if (octal) {
      bytes.push(parseInt(octal[0], 8));
      i += 2;
    } else {
      bytes.push(escapes[next] ?? next.charCodeAt(0));
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

/** `a/src/x.ts` → `src/x.ts`; `/dev/null` → `null`. Also git's mnemonic prefixes. */
function stripPrefix(path: string): string | null {
  if (path === "/dev/null") return null;
  return /^[abciwo]\//.test(path) ? path.slice(2) : path;
}

/** The two paths after `diff --git `, which may be quoted or contain spaces. */
function gitHeaderPaths(rest: string): [string, string] {
  if (rest.startsWith('"')) {
    let end = 1;
    while (end < rest.length && rest[end] !== '"') {
      end += rest[end] === "\\" ? 2 : 1;
    }
    return [
      unquoteGitPath(rest.slice(0, end + 1)),
      unquoteGitPath(rest.slice(end + 2)),
    ];
  }
  if (rest.endsWith('"')) {
    const split = rest.lastIndexOf(' "');
    return [rest.slice(0, split), unquoteGitPath(rest.slice(split + 1))];
  }
  // Without a rename both sides name the same path, so split in the middle.
  const middle = (rest.length - 1) / 2;
  if (Number.isInteger(middle) && rest[middle] === " ") {
    const before = rest.slice(0, middle);
    const after = rest.slice(middle + 1);
    if (stripPrefix(before) === stripPrefix(after)) return [before, after];
  }
  const split = rest.indexOf(" b/");
  if (split >= 0) return [rest.slice(0, split), rest.slice(split + 1)];
  const space = rest.indexOf(" ");
  return space < 0
    ? [rest, rest]
    : [rest.slice(0, space), rest.slice(space + 1)];
}

/** A `---` or `+++` path, without its prefix or a plain diff's timestamp. */
function headerPath(value: string): string | null {
  const path = value.startsWith('"')
    ? unquoteGitPath(value.slice(0, value.lastIndexOf('"') + 1))
    : value.split("\t", 1)[0]!;
  return stripPrefix(path);
}

interface FileDraft extends ParsedFileDiff {
  added: boolean;
  deleted: boolean;
  renamed: boolean;
  copied: boolean;
  sawOld: boolean;
}

function draftFile(oldPath: string | null, newPath: string | null): FileDraft {
  return {
    oldPath,
    newPath,
    path: "",
    status: "modified",
    binary: false,
    hunks: [],
    additions: 0,
    deletions: 0,
    added: false,
    deleted: false,
    renamed: false,
    copied: false,
    sawOld: false,
  };
}

function settleFile(draft: FileDraft): ParsedFileDiff {
  const oldPath = draft.added && !draft.copied ? null : draft.oldPath;
  const newPath = draft.deleted ? null : draft.newPath;
  const status: ParsedFileDiff["status"] =
    draft.copied || oldPath === null
      ? "added"
      : newPath === null
        ? "deleted"
        : draft.renamed || oldPath !== newPath
          ? "renamed"
          : "modified";
  return {
    oldPath,
    newPath,
    path: newPath ?? oldPath ?? "",
    status,
    ...(draft.oldMode !== undefined && { oldMode: draft.oldMode }),
    ...(draft.newMode !== undefined && { newMode: draft.newMode }),
    binary: draft.binary,
    hunks: draft.hunks,
    additions: draft.additions,
    deletions: draft.deletions,
  };
}

/**
 * Reads a unified diff: `git diff` output (renames, modes, binary markers,
 * quoted paths) or a plain `---`/`+++` diff. Text that is not a diff is
 * skipped, so a patch with no files returns `[]`.
 */
export function parseUnifiedPatch(patch: string): ParsedFileDiff[] {
  const own = patch.length > DETACH_PATCH_LENGTH ? detach : keep;
  const files: ParsedFileDiff[] = [];
  const at: {
    file: FileDraft | null;
    hunk: DiffHunk | null;
    last: DiffLine | null;
  } = { file: null, hunk: null, last: null };
  let oldLeft = 0;
  let newLeft = 0;
  let oldNumber = 0;
  let newNumber = 0;

  const start = (oldPath: string | null, newPath: string | null) => {
    if (at.file) files.push(settleFile(at.file));
    at.hunk = null;
    at.last = null;
    at.file = draftFile(oldPath, newPath);
    return at.file;
  };
  const push = (line: DiffLine) => {
    at.hunk?.lines.push(line);
    at.last = line;
  };

  for (const raw of patch.split("\n")) {
    if (at.hunk && at.file && (oldLeft > 0 || newLeft > 0)) {
      const sign = raw[0];
      if (sign === "+" && newLeft > 0) {
        push({
          type: "add",
          text: own(raw.slice(1)),
          oldNumber: null,
          newNumber: newNumber++,
        });
        newLeft--;
        at.file.additions++;
        continue;
      }
      if (sign === "-" && oldLeft > 0) {
        push({
          type: "del",
          text: own(raw.slice(1)),
          oldNumber: oldNumber++,
          newNumber: null,
        });
        oldLeft--;
        at.file.deletions++;
        continue;
      }
      // Some tools strip the space from empty context lines.
      if ((sign === " " || raw === "") && oldLeft > 0 && newLeft > 0) {
        push({
          type: "context",
          text: own(raw.slice(1)),
          oldNumber: oldNumber++,
          newNumber: newNumber++,
        });
        oldLeft--;
        newLeft--;
        continue;
      }
      if (sign !== "\\") {
        // A hunk shorter than its header said: read the line as a header.
        at.hunk = null;
        oldLeft = 0;
        newLeft = 0;
      }
    }

    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (line.startsWith("\\")) {
      if (at.last) at.last.noNewline = true;
      continue;
    }
    if (line.startsWith("diff --git ")) {
      const [before, after] = gitHeaderPaths(line.slice(11));
      start(stripPrefix(before), stripPrefix(after));
      continue;
    }
    if (line.startsWith("@@ ")) {
      const match = HUNK_HEADER.exec(line);
      if (!match) continue;
      const file = at.file ?? start("", "");
      const hunk: DiffHunk = {
        oldStart: Number(match[1]),
        oldLines: match[2] === undefined ? 1 : Number(match[2]),
        newStart: Number(match[3]),
        newLines: match[4] === undefined ? 1 : Number(match[4]),
        heading: own(match[5] ?? ""),
        lines: [],
      };
      file.hunks.push(hunk);
      at.hunk = hunk;
      at.last = null;
      oldNumber = hunk.oldStart;
      newNumber = hunk.newStart;
      oldLeft = hunk.oldLines;
      newLeft = hunk.newLines;
      continue;
    }
    if (line.startsWith("--- ")) {
      // In a plain diff, `---` after a file's hunks starts the next file.
      const file =
        at.file && !at.file.sawOld && !at.file.hunks.length
          ? at.file
          : start(null, null);
      file.oldPath = headerPath(line.slice(4));
      file.sawOld = true;
      if (file.oldPath === null) file.added = true;
      continue;
    }
    if (line.startsWith("+++ ")) {
      const file = at.file ?? start(null, null);
      file.newPath = headerPath(line.slice(4));
      if (file.newPath === null) file.deleted = true;
      continue;
    }
    const file = at.file;
    if (!file || file.hunks.length) continue;
    if (line.startsWith("new file mode ")) {
      file.added = true;
      file.newMode = line.slice(14).trim();
    } else if (line.startsWith("deleted file mode ")) {
      file.deleted = true;
      file.oldMode = line.slice(18).trim();
    } else if (line.startsWith("old mode ")) {
      file.oldMode = line.slice(9).trim();
    } else if (line.startsWith("new mode ")) {
      file.newMode = line.slice(9).trim();
    } else if (line.startsWith("rename from ")) {
      file.renamed = true;
      file.oldPath = unquoteGitPath(line.slice(12));
    } else if (line.startsWith("rename to ")) {
      file.renamed = true;
      file.newPath = unquoteGitPath(line.slice(10));
    } else if (line.startsWith("copy from ")) {
      file.copied = true;
      file.oldPath = unquoteGitPath(line.slice(10));
    } else if (line.startsWith("copy to ")) {
      file.copied = true;
      file.newPath = unquoteGitPath(line.slice(8));
    } else if (line.startsWith("index ")) {
      const mode = /^index \S+ (\d+)$/.exec(line)?.[1];
      if (mode && file.oldMode === undefined && file.newMode === undefined) {
        file.oldMode = mode;
        file.newMode = mode;
      }
    } else if (
      line.startsWith("Binary files ") ||
      line.startsWith("GIT binary patch")
    ) {
      file.binary = true;
    }
  }
  if (at.file) files.push(settleFile(at.file));
  return files;
}

/**
 * Writes one parsed or computed file diff back out as a `git diff` patch,
 * the shape `ArtifactsDiffFile.patch` takes. `parseUnifiedPatch` reads it
 * back unchanged.
 */
export function formatUnifiedPatch(diff: ParsedFileDiff): string {
  const before = diff.oldPath ?? diff.path;
  const after = diff.newPath ?? diff.path;
  const out = [`diff --git a/${before} b/${after}`];
  if (diff.status === "added")
    out.push(`new file mode ${diff.newMode ?? "100644"}`);
  else if (diff.status === "deleted") {
    out.push(`deleted file mode ${diff.oldMode ?? "100644"}`);
  } else if (diff.oldMode && diff.newMode && diff.oldMode !== diff.newMode) {
    out.push(`old mode ${diff.oldMode}`, `new mode ${diff.newMode}`);
  }
  if (diff.status === "renamed") {
    out.push(`rename from ${before}`, `rename to ${after}`);
  }
  const oldName = diff.oldPath === null ? "/dev/null" : `a/${before}`;
  const newName = diff.newPath === null ? "/dev/null" : `b/${after}`;
  if (diff.binary) {
    out.push(`Binary files ${oldName} and ${newName} differ`);
  } else if (diff.hunks.length) {
    out.push(`--- ${oldName}`, `+++ ${newName}`);
    for (const hunk of diff.hunks) {
      out.push(hunkHeader(hunk));
      for (const line of hunk.lines) {
        out.push(
          (line.type === "add" ? "+" : line.type === "del" ? "-" : " ") +
            line.text,
        );
        if (line.noNewline) out.push("\\ No newline at end of file");
      }
    }
  }
  return out.join("\n") + "\n";
}

const EQUAL = 0;
const DELETE = 1;
const INSERT = 2;

/**
 * Myers' O(ND) diff in linear space (bisect at the middle snake, as in
 * diff-match-patch). Returns the edit script, or `null` once `budget` work
 * units are spent.
 */
function diffSequences(
  a: Int32Array,
  b: Int32Array,
  budget: number,
): number[] | null {
  const ops: number[] = [];
  let cost = 0;

  const bisect = (
    aLo: number,
    aHi: number,
    bLo: number,
    bHi: number,
  ): [number, number] | "none" | null => {
    const n = aHi - aLo;
    const m = bHi - bLo;
    const maxD = Math.ceil((n + m) / 2);
    const offset = maxD;
    const length = 2 * maxD + 2;
    const forward = new Int32Array(length).fill(-1);
    const reverse = new Int32Array(length).fill(-1);
    forward[offset + 1] = 0;
    reverse[offset + 1] = 0;
    const delta = n - m;
    const front = delta % 2 !== 0;
    let k1start = 0;
    let k1end = 0;
    let k2start = 0;
    let k2end = 0;
    for (let d = 0; d < maxD; d++) {
      for (let k1 = -d + k1start; k1 <= d - k1end; k1 += 2) {
        const i1 = offset + k1;
        let x1 =
          k1 === -d || (k1 !== d && forward[i1 - 1]! < forward[i1 + 1]!)
            ? forward[i1 + 1]!
            : forward[i1 - 1]! + 1;
        let y1 = x1 - k1;
        const x0 = x1;
        while (x1 < n && y1 < m && a[aLo + x1] === b[bLo + y1]) {
          x1++;
          y1++;
        }
        cost += 1 + x1 - x0;
        forward[i1] = x1;
        if (x1 > n) k1end += 2;
        else if (y1 > m) k1start += 2;
        else if (front) {
          const i2 = offset + delta - k1;
          if (i2 >= 0 && i2 < length && reverse[i2] !== -1) {
            if (x1 >= n - reverse[i2]!) return [aLo + x1, bLo + y1];
          }
        }
      }
      for (let k2 = -d + k2start; k2 <= d - k2end; k2 += 2) {
        const i2 = offset + k2;
        let x2 =
          k2 === -d || (k2 !== d && reverse[i2 - 1]! < reverse[i2 + 1]!)
            ? reverse[i2 + 1]!
            : reverse[i2 - 1]! + 1;
        let y2 = x2 - k2;
        const x0 = x2;
        while (x2 < n && y2 < m && a[aHi - 1 - x2] === b[bHi - 1 - y2]) {
          x2++;
          y2++;
        }
        cost += 1 + x2 - x0;
        reverse[i2] = x2;
        if (x2 > n) k2end += 2;
        else if (y2 > m) k2start += 2;
        else if (!front) {
          const i1 = offset + delta - k2;
          if (i1 >= 0 && i1 < length && forward[i1] !== -1) {
            const x1 = forward[i1]!;
            const y1 = x1 - (i1 - offset);
            if (x1 >= n - x2) return [aLo + x1, bLo + y1];
          }
        }
      }
      if (cost > budget) return null;
    }
    return "none";
  };

  const walk = (
    aLo: number,
    aHi: number,
    bLo: number,
    bHi: number,
  ): boolean => {
    while (aLo < aHi && bLo < bHi && a[aLo] === b[bLo]) {
      ops.push(EQUAL);
      aLo++;
      bLo++;
    }
    let suffix = 0;
    while (aLo < aHi && bLo < bHi && a[aHi - 1] === b[bHi - 1]) {
      aHi--;
      bHi--;
      suffix++;
    }
    if (aLo === aHi || bLo === bHi) {
      for (let i = aLo; i < aHi; i++) ops.push(DELETE);
      for (let i = bLo; i < bHi; i++) ops.push(INSERT);
    } else {
      const split = bisect(aLo, aHi, bLo, bHi);
      if (split === null) return false;
      const stuck =
        split === "none" ||
        (split[0] === aLo && split[1] === bLo) ||
        (split[0] === aHi && split[1] === bHi);
      if (stuck) {
        for (let i = aLo; i < aHi; i++) ops.push(DELETE);
        for (let i = bLo; i < bHi; i++) ops.push(INSERT);
      } else if (
        !walk(aLo, split[0], bLo, split[1]) ||
        !walk(split[0], aHi, split[1], bHi)
      ) {
        return false;
      }
    }
    for (let i = 0; i < suffix; i++) ops.push(EQUAL);
    return true;
  };

  return walk(0, a.length, 0, b.length) ? ops : null;
}

function splitText(text: string): { lines: string[]; missingNewline: boolean } {
  if (text === "") return { lines: [], missingNewline: false };
  const lines = text.split("\n");
  const missingNewline = lines[lines.length - 1] !== "";
  if (!missingNewline) lines.pop();
  return { lines, missingNewline };
}

/** Lines of a file's full text, without the empty line a final newline adds. */
export function diffSourceLines(text: string): string[] {
  return splitText(text).lines;
}

/** Group an edit script into hunks with `context` unchanged lines around each change. */
function buildHunks(
  ops: Uint8Array,
  a: string[],
  b: string[],
  aMissingNewline: boolean,
  bMissingNewline: boolean,
  context: number,
): Pick<ParsedFileDiff, "hunks" | "additions" | "deletions"> {
  const count = ops.length;
  const oldAt = new Int32Array(count + 1);
  const newAt = new Int32Array(count + 1);
  for (let i = 0; i < count; i++) {
    oldAt[i + 1] = oldAt[i]! + (ops[i] === INSERT ? 0 : 1);
    newAt[i + 1] = newAt[i]! + (ops[i] === DELETE ? 0 : 1);
  }
  const hunks: DiffHunk[] = [];
  let additions = 0;
  let deletions = 0;
  let i = 0;
  while (i < count) {
    if (ops[i] === EQUAL) {
      i++;
      continue;
    }
    // Extend the group while the next change is within twice the context.
    let end = i;
    let scan = i;
    while (scan < count) {
      if (ops[scan] !== EQUAL) {
        end = scan + 1;
        scan++;
      } else if (scan - end < 2 * context) {
        scan++;
      } else break;
    }
    const from = Math.max(0, i - context);
    const to = Math.min(count, end + context);
    const lines: DiffLine[] = [];
    for (let at = from; at < to; at++) {
      const op = ops[at];
      const o = oldAt[at]!;
      const n = newAt[at]!;
      let line: DiffLine;
      if (op === EQUAL) {
        line = {
          type: "context",
          text: b[n]!,
          oldNumber: o + 1,
          newNumber: n + 1,
        };
        if (bMissingNewline && n === b.length - 1) line.noNewline = true;
      } else if (op === DELETE) {
        deletions++;
        line = { type: "del", text: a[o]!, oldNumber: o + 1, newNumber: null };
        if (aMissingNewline && o === a.length - 1) line.noNewline = true;
      } else {
        additions++;
        line = { type: "add", text: b[n]!, oldNumber: null, newNumber: n + 1 };
        if (bMissingNewline && n === b.length - 1) line.noNewline = true;
      }
      lines.push(line);
    }
    const oldLines = oldAt[to]! - oldAt[from]!;
    const newLines = newAt[to]! - newAt[from]!;
    hunks.push({
      // Git numbers an empty side from the line before it.
      oldStart: oldLines ? oldAt[from]! + 1 : oldAt[from]!,
      oldLines,
      newStart: newLines ? newAt[from]! + 1 : newAt[from]!,
      newLines,
      heading: "",
      lines,
    });
    i = to;
  }
  return { hunks, additions, deletions };
}

/**
 * Line diff of two texts, grouped into hunks like `git diff`. A changed
 * span over `MAX_DIFF_LINES` lines on either side, or one that takes too
 * long, shows as removed and re-added lines with `approximate: true`.
 */
export function computeFileDiff(
  oldText: string,
  newText: string,
  contextLines = 3,
): ParsedFileDiff {
  const a = splitText(oldText);
  const b = splitText(newText);
  // Lines become numbers so comparisons are cheap. A last line without a
  // newline differs from the same text with one, as in git.
  const ids = new Map<string, number>();
  const toIds = ({ lines, missingNewline }: typeof a) => {
    const out = new Int32Array(lines.length);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      let id = ids.get(line);
      if (id === undefined) {
        id = ids.size + 1;
        ids.set(line, id);
      }
      out[i] = missingNewline && i === lines.length - 1 ? -id : id;
    }
    return out;
  };
  const left = toIds(a);
  const right = toIds(b);
  let start = 0;
  while (
    start < left.length &&
    start < right.length &&
    left[start] === right[start]
  ) {
    start++;
  }
  let endA = left.length;
  let endB = right.length;
  while (endA > start && endB > start && left[endA - 1] === right[endB - 1]) {
    endA--;
    endB--;
  }
  const middle =
    endA - start <= MAX_DIFF_LINES && endB - start <= MAX_DIFF_LINES
      ? diffSequences(
          left.subarray(start, endA),
          right.subarray(start, endB),
          LINE_DIFF_BUDGET,
        )
      : null;
  const ops = new Uint8Array(
    start +
      (left.length - endA) +
      (middle?.length ?? endA - start + endB - start),
  );
  let at = start;
  if (middle) {
    ops.set(middle, at);
    at += middle.length;
  } else {
    ops.fill(DELETE, at, at + endA - start);
    at += endA - start;
    ops.fill(INSERT, at, at + endB - start);
    at += endB - start;
  }
  const result = buildHunks(
    ops,
    a.lines,
    b.lines,
    a.missingNewline,
    b.missingNewline,
    contextLines,
  );
  return {
    oldPath: null,
    newPath: null,
    path: "",
    status: "modified",
    binary: false,
    ...result,
    ...(!middle && { approximate: true }),
  };
}

const WORD = /\w+|\s+|[^\w\s]+/g;

function tokenOffsets(tokens: readonly string[]) {
  const offsets = new Int32Array(tokens.length + 1);
  for (let i = 0; i < tokens.length; i++) {
    offsets[i + 1] = offsets[i]! + tokens[i]!.length;
  }
  return offsets;
}

/** Join ranges that touch or are separated only by whitespace. */
function mergeRanges(ranges: DiffRange[], line: string): DiffRange[] {
  const merged: [number, number][] = [];
  for (const [start, end] of ranges) {
    const previous = merged[merged.length - 1];
    if (previous && /^\s*$/.test(line.slice(previous[1], start))) {
      previous[1] = end;
    } else merged.push([start, end]);
  }
  return merged;
}

/** The characters of tokens `from` to `to`, as one range. */
const tokenSpan = (
  offsets: Int32Array,
  from: number,
  to: number,
): DiffRange[] => (to > from ? [[offsets[from]!, offsets[to]!]] : []);

/**
 * Which words changed between a removed line and the added line paired with
 * it. Lines over `MAX_DIFF_LINE_LENGTH` get no ranges. When the changed
 * middle has over `MAX_ALIGNMENT_COMPARISONS` token pairs, the whole middle
 * is one range.
 */
export function computeWordDiffRanges(
  oldLine: string,
  newLine: string,
): WordDiffRanges {
  if (
    oldLine === newLine ||
    oldLine.length > MAX_DIFF_LINE_LENGTH ||
    newLine.length > MAX_DIFF_LINE_LENGTH
  ) {
    return { oldRanges: [], newRanges: [] };
  }
  const a = oldLine.match(WORD) ?? [];
  const b = newLine.match(WORD) ?? [];
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const offsetsA = tokenOffsets(a);
  const offsetsB = tokenOffsets(b);
  if ((endA - start) * (endB - start) > MAX_ALIGNMENT_COMPARISONS) {
    return {
      oldRanges: tokenSpan(offsetsA, start, endA),
      newRanges: tokenSpan(offsetsB, start, endB),
    };
  }
  const ids = new Map<string, number>();
  const toIds = (tokens: readonly string[], from: number, to: number) => {
    const out = new Int32Array(to - from);
    for (let i = from; i < to; i++) {
      let id = ids.get(tokens[i]!);
      if (id === undefined) {
        id = ids.size;
        ids.set(tokens[i]!, id);
      }
      out[i - from] = id;
    }
    return out;
  };
  const ops = diffSequences(
    toIds(a, start, endA),
    toIds(b, start, endB),
    Number.POSITIVE_INFINITY,
  )!;
  const oldRanges: DiffRange[] = [];
  const newRanges: DiffRange[] = [];
  let i = start;
  let j = start;
  for (const op of ops) {
    if (op === EQUAL) {
      i++;
      j++;
    } else if (op === DELETE) {
      oldRanges.push([offsetsA[i]!, offsetsA[i + 1]!]);
      i++;
    } else {
      newRanges.push([offsetsB[j]!, offsetsB[j + 1]!]);
      j++;
    }
  }
  return {
    oldRanges: mergeRanges(oldRanges, oldLine),
    newRanges: mergeRanges(newRanges, newLine),
  };
}

/** Shared leading and trailing characters, ignoring indentation. */
function similarity(a: string, b: string) {
  const left = a.trimStart();
  const right = b.trimStart();
  const max = Math.min(left.length, right.length, MAX_DIFF_LINE_LENGTH);
  let prefix = 0;
  while (prefix < max && left.charCodeAt(prefix) === right.charCodeAt(prefix)) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < max - prefix &&
    left.charCodeAt(left.length - 1 - suffix) ===
      right.charCodeAt(right.length - 1 - suffix)
  ) {
    suffix++;
  }
  return prefix + suffix;
}

/**
 * Pairs removed and added lines of one change block for side-by-side rows
 * and word diffs. Equal counts pair in order. Otherwise each line of the
 * shorter side goes to its most similar line on the longer side, keeping
 * order, unless that takes over `MAX_ALIGNMENT_COMPARISONS` comparisons.
 * Returns `[removed index, added index]` rows; `null` is an empty cell.
 */
export function alignChangeBlock(
  removed: readonly string[],
  added: readonly string[],
): Array<readonly [number | null, number | null]> {
  const m = removed.length;
  const n = added.length;
  const rows: Array<readonly [number | null, number | null]> = [];
  const fewer = Math.min(m, n);
  const surplus = Math.abs(m - n);
  if (
    m === n ||
    fewer === 0 ||
    fewer * (surplus + 1) > MAX_ALIGNMENT_COMPARISONS
  ) {
    for (let i = 0; i < Math.max(m, n); i++) {
      rows.push([i < m ? i : null, i < n ? i : null]);
    }
    return rows;
  }
  const removedShorter = m < n;
  const short = removedShorter ? removed : added;
  const long = removedShorter ? added : removed;
  const width = surplus + 1;
  // score[i][j]: best total when short line i pairs with long line i + j.
  const score = new Float64Array(fewer * width);
  const from = new Int32Array(fewer * width);
  for (let i = 0; i < fewer; i++) {
    let best = Number.NEGATIVE_INFINITY;
    let bestJ = 0;
    for (let j = 0; j < width; j++) {
      if (i > 0 && score[(i - 1) * width + j]! > best) {
        best = score[(i - 1) * width + j]!;
        bestJ = j;
      }
      score[i * width + j] =
        (i > 0 ? best : 0) + similarity(short[i]!, long[i + j]!);
      from[i * width + j] = bestJ;
    }
  }
  let j = 0;
  for (let k = 1; k < width; k++) {
    if (score[(fewer - 1) * width + k]! > score[(fewer - 1) * width + j]!)
      j = k;
  }
  const shifts = new Int32Array(fewer);
  for (let i = fewer - 1; i >= 0; i--) {
    shifts[i] = j;
    j = from[i * width + j]!;
  }
  const single = (index: number) =>
    removedShorter ? ([null, index] as const) : ([index, null] as const);
  let next = 0;
  for (let i = 0; i < fewer; i++) {
    const target = i + shifts[i]!;
    while (next < target) rows.push(single(next++));
    rows.push(removedShorter ? [i, next] : [next, i]);
    next++;
  }
  while (next < long.length) rows.push(single(next++));
  return rows;
}

// =============================================================================
// Rows: hunks and expanded context, laid out for one mode
// =============================================================================

/** Lines shown per click on Expand up or Expand down. */
const EXPAND_STEP = 20;
/** Gaps this small open automatically. */
const COLLAPSE_THRESHOLD = 2;
const LINE_HEIGHT = 20;
const GAP_HEIGHT = 32;

interface Expansion {
  fromStart: number;
  fromEnd: number;
}

type DiffRow =
  | {
      kind: "gap";
      gap: number;
      hidden: number;
      /** Can reveal lines above the next hunk. */
      up: boolean;
      /** Can reveal lines below the previous hunk. */
      down: boolean;
      header: string | null;
    }
  | { kind: "line"; line: DiffLine; pair: DiffLine | null }
  | { kind: "split"; left: DiffLine | null; right: DiffLine | null };

function hunkHeader(hunk: DiffHunk) {
  return `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@${hunk.heading ? ` ${hunk.heading}` : ""}`;
}

/** Old line numbers or new, whichever full text is known, give the hidden context lines. */
interface ContextSource {
  oldLines: readonly string[] | null;
  newLines: readonly string[] | null;
}

function buildRows(
  diff: ParsedFileDiff,
  mode: ArtifactsDiffMode,
  expansions: ReadonlyMap<number, Expansion>,
  { oldLines, newLines }: ContextSource,
): DiffRow[] {
  const rows: DiffRow[] = [];
  const canExpand = Boolean(oldLines || newLines);
  const pushContext = (oldNumber: number, newNumber: number) => {
    const text = oldLines?.[oldNumber - 1] ?? newLines?.[newNumber - 1] ?? "";
    const line: DiffLine = { type: "context", text, oldNumber, newNumber };
    rows.push(
      mode === "split"
        ? { kind: "split", left: line, right: line }
        : { kind: "line", line, pair: null },
    );
  };
  const pushGap = (
    gap: number,
    from: number,
    to: number,
    offset: number,
    header: string | null,
    up: boolean,
    down: boolean,
  ) => {
    const size = Math.max(0, to - from + 1);
    if (!canExpand) {
      if (header !== null) {
        rows.push({
          kind: "gap",
          gap,
          hidden: size,
          up: false,
          down: false,
          header,
        });
      }
      return;
    }
    if (size === 0) return;
    const expansion = expansions.get(gap);
    let top = down ? Math.min(size, expansion?.fromStart ?? 0) : 0;
    let bottom = up ? Math.min(size - top, expansion?.fromEnd ?? 0) : 0;
    const all = expansion?.fromStart === Number.POSITIVE_INFINITY;
    if (all || size - top - bottom <= COLLAPSE_THRESHOLD) {
      top = size;
      bottom = 0;
    }
    for (let i = 0; i < top; i++) pushContext(from + i, from + i + offset);
    const hidden = size - top - bottom;
    if (hidden > 0) rows.push({ kind: "gap", gap, hidden, up, down, header });
    for (let i = to - bottom + 1; i <= to; i++) pushContext(i, i + offset);
  };
  const pushBlock = (block: DiffLine[]) => {
    const removed = block.filter((line) => line.type === "del");
    const added = block.filter((line) => line.type === "add");
    const pairs = alignChangeBlock(
      removed.map((line) => line.text),
      added.map((line) => line.text),
    );
    if (mode === "split") {
      for (const [r, a] of pairs) {
        rows.push({
          kind: "split",
          left: r === null ? null : removed[r]!,
          right: a === null ? null : added[a]!,
        });
      }
      return;
    }
    const partner = new Map<DiffLine, DiffLine>();
    for (const [r, a] of pairs) {
      if (r !== null && a !== null) {
        partner.set(removed[r]!, added[a]!);
        partner.set(added[a]!, removed[r]!);
      }
    }
    for (const line of block) {
      rows.push({ kind: "line", line, pair: partner.get(line) ?? null });
    }
  };

  let previousOldEnd = 0;
  let offset = 0;
  diff.hunks.forEach((hunk, index) => {
    const oldFirst = hunk.oldLines ? hunk.oldStart : hunk.oldStart + 1;
    const newFirst = hunk.newLines ? hunk.newStart : hunk.newStart + 1;
    offset = newFirst - oldFirst;
    pushGap(
      index,
      previousOldEnd + 1,
      oldFirst - 1,
      offset,
      hunkHeader(hunk),
      true,
      index > 0,
    );
    let block: DiffLine[] = [];
    for (const line of hunk.lines) {
      if (line.type === "context") {
        if (block.length) pushBlock(block);
        block = [];
        if (mode === "split")
          rows.push({ kind: "split", left: line, right: line });
        else rows.push({ kind: "line", line, pair: null });
      } else block.push(line);
    }
    if (block.length) pushBlock(block);
    previousOldEnd = oldFirst + hunk.oldLines - 1;
    // Lines after this hunk are shifted by what it added and removed.
    offset = newFirst + hunk.newLines - (oldFirst + hunk.oldLines);
  });
  if (canExpand && diff.hunks.length) {
    const oldTotal = oldLines ? oldLines.length : newLines!.length - offset;
    pushGap(
      diff.hunks.length,
      previousOldEnd + 1,
      oldTotal,
      offset,
      null,
      false,
      true,
    );
  }
  return rows;
}

// =============================================================================
// Highlighting: plain text first, then Shiki per chunk once a command returns
// =============================================================================

/** Highlighting stops for a side over this many characters. */
const MAX_HIGHLIGHT_CHARS = 100_000;
const CHUNK_LINES = 200;
// Lines highlighted before a chunk and thrown away, so a comment or string
// that opened earlier still colours the chunk correctly.
const CHUNK_LEAD = 40;
const HIGHLIGHT_CACHE_SIZE = 500;

/** Shiki's `<span class="line">` elements of a chunk, `null` where highlighting failed. */
type HighlightedLines = readonly (HastNode | null)[];

// Shared across files: identical chunks highlight once.
const highlightCache = new Map<string, HighlightedLines>();

function cachedHighlight(key: string) {
  const value = highlightCache.get(key);
  if (value) {
    highlightCache.delete(key);
    highlightCache.set(key, value);
  }
  return value;
}

function storeHighlight(key: string, value: HighlightedLines) {
  highlightCache.set(key, value);
  if (highlightCache.size > HIGHLIGHT_CACHE_SIZE) {
    highlightCache.delete(highlightCache.keys().next().value!);
  }
}

/** A 53-bit string hash (cyrb53) for cache keys. */
function hashText(text: string) {
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

interface Chunk {
  key: string;
  text: string;
  lead: number;
  count: number;
}

/** One side's known lines as contiguous runs: the full file, or each hunk's lines. */
interface HighlightSide {
  starts: number[];
  runs: (readonly string[])[];
  chunks: Map<string, Chunk>;
}

function createSide(
  enabled: boolean,
  full: readonly string[] | null,
  hunks: readonly DiffHunk[],
  side: "old" | "new",
): HighlightSide | null {
  if (!enabled) return null;
  const starts: number[] = [];
  const runs: (readonly string[])[] = [];
  if (full) {
    starts.push(1);
    runs.push(full);
  } else {
    for (const hunk of hunks) {
      const lines: string[] = [];
      let first = 0;
      for (const line of hunk.lines) {
        const number = side === "old" ? line.oldNumber : line.newNumber;
        if (number === null) continue;
        if (!lines.length) first = number;
        lines.push(line.text);
      }
      if (lines.length) {
        starts.push(first);
        runs.push(lines);
      }
    }
  }
  return { starts, runs, chunks: new Map() };
}

function locate(side: HighlightSide | null, lang: string, number: number) {
  if (!side) return null;
  let lo = 0;
  let hi = side.starts.length - 1;
  let run = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (side.starts[mid]! <= number) {
      run = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (run < 0) return null;
  const lines = side.runs[run]!;
  const index = number - side.starts[run]!;
  if (index >= lines.length) return null;
  const block = Math.floor(index / CHUNK_LINES);
  const id = `${run}:${block}`;
  let chunk = side.chunks.get(id);
  if (!chunk) {
    const from = block * CHUNK_LINES;
    const to = Math.min(lines.length, from + CHUNK_LINES);
    const leadFrom = Math.max(0, from - CHUNK_LEAD);
    const text = lines
      .slice(leadFrom, to)
      .map((line) => (line.length > MAX_DIFF_LINE_LENGTH ? "" : line))
      .join("\n");
    chunk = {
      key: `${lang}\0${hashText(text)}`,
      text,
      lead: from - leadFrom,
      count: to - from,
    };
    side.chunks.set(id, chunk);
  }
  return {
    chunk,
    index: index - block * CHUNK_LINES,
    long: lines[index]!.length > MAX_DIFF_LINE_LENGTH,
  };
}

/** Shiki's `<span class="line">` elements, one per source line. */
function highlightChunk(hast: HastNode | null, chunk: Chunk): HighlightedLines {
  const total = chunk.lead + chunk.count;
  const pre = hast?.type === "root" ? hast.children[0] : undefined;
  const code =
    pre?.type === "element"
      ? pre.children.find(
          (node) => node.type === "element" && node.tagName === "code",
        )
      : undefined;
  if (code?.type === "element") {
    const parts = code.children.filter((node) => node.type === "element");
    if (parts.length === total) return parts.slice(chunk.lead);
  }
  return Array.from({ length: chunk.count }, () => null);
}

/**
 * One chunk of one side, highlighted. A query rather than a Command, so a
 * server render waits for it and ships highlighted markup, as React's does
 * once its `ShikiProvider` has loaded.
 */
class HighlightDiffChunk extends Query.Service<HighlightDiffChunk>()(
  "kumo/ArtifactsDiffHighlight",
  {
    args: {
      lang: Schema.String,
      key: Schema.String,
      text: Schema.String,
      lead: Schema.Number,
      count: Schema.Number,
    },
    success: Schema.Array(Schema.NullOr(Schema.Json)),
    staleTime: "Infinity",
  },
) {
  static readonly layer = this.toLayer((chunk) =>
    Effect.promise(async () => {
      let lines = cachedHighlight(chunk.key);
      if (!lines) {
        const hast = await highlightToHast(chunk.text, chunk.lang).catch(
          () => null,
        );
        lines = highlightChunk(hast, chunk);
        storeHighlight(chunk.key, lines);
      }
      return lines as never;
    }),
  );
}

// HAST property names that differ from their attribute.
const attributeName = (name: string) =>
  name === "className"
    ? "class"
    : name === "tabIndex"
      ? "tabindex"
      : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/**
 * Wraps word ranges in `<mark>` inside a run of text. `start` is the run's
 * offset in its line, for runs inside a highlighted line's tokens.
 */
function markText<M>(
  h: Html.H<M>,
  text: string,
  ranges: readonly DiffRange[],
  className: string,
  start = 0,
) {
  const parts: unknown[] = [];
  let at = 0;
  for (const [from, to] of ranges) {
    const begin = Math.max(from - start, at);
    const end = Math.min(to - start, text.length);
    if (end <= begin) continue;
    if (begin > at) parts.push(text.slice(at, begin));
    parts.push(h.mark.class(className).children(text.slice(begin, end)));
    at = end;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}

interface Marks {
  readonly ranges: readonly DiffRange[];
  readonly className: string;
  /** Characters of the line before the next text node. */
  at: number;
}

/** A highlighted line's HAST as view, with word ranges marked inside its tokens without breaking them. */
const hastView = <M>(
  h: Html.H<M>,
  node: HastNode,
  marks: Marks | null,
): any => {
  if (node.type === "text") {
    if (!marks) return node.value;
    const start = marks.at;
    marks.at += node.value.length;
    return markText(h, node.value, marks.ranges, marks.className, start);
  }
  const children = node.children.map((child) => hastView(h, child, marks));
  if (node.type === "root") return children;
  const attrs: Record<string, string> = {};
  for (const [key, value] of Object.entries(node.properties)) {
    if (value == null || value === false) continue;
    attrs[attributeName(key)] = Array.isArray(value)
      ? value.join(" ")
      : String(value);
  }
  return (h as any)[node.tagName].attrs(attrs).children(...children);
};

// =============================================================================
// Virtual rows
// =============================================================================

/** Files with more rows than this render only the rows near the viewport. */
const VIRTUALIZE_ROWS = 200;
const OVERSCAN_ROWS_UNIFIED = 32;
const OVERSCAN_ROWS_SPLIT = 20;
const INITIAL_ROWS = 60;

function isOverflowScrollableY(element: HTMLElement): boolean {
  const { overflowY } = getComputedStyle(element);
  return (
    overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay"
  );
}

function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) {
      return null;
    }
    if (isOverflowScrollableY(node)) {
      return node;
    }
  }
  return null;
}

/** The last row starting at or above `y`. */
function rowAt(offsets: Int32Array, y: number) {
  let lo = 0;
  let hi = offsets.length - 2;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (offsets[mid]! <= y) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** Where each row starts, from the row count and which rows are gaps. */
function rowOffsets(count: number, gaps: readonly number[]) {
  const isGap = new Set(gaps);
  const out = new Int32Array(count + 1);
  for (let i = 0; i < count; i++) {
    out[i + 1] = out[i]! + (isGap.has(i) ? GAP_HEIGHT : LINE_HEIGHT);
  }
  return out;
}

/** Reports the rows to render: those on screen, plus `overscan` either side. */
const WatchRows = Mount.makeStream(
  "KumoArtifactsDiffRows",
  {
    args: {
      count: Schema.Number,
      gaps: Schema.Array(Schema.Number),
      overscan: Schema.Number,
    },
  },
  (element: HTMLElement, args, changes) =>
    Stream.callback<{ readonly from: number; readonly to: number }>(
      Effect.fnUntraced(function* (queue) {
        let current = args;
        let offsets = rowOffsets(current.count, current.gaps);
        let last = "";
        let frame = 0;
        const clip = scrollParent(element);
        const update = () => {
          frame = 0;
          const count = current.count;
          const rect = element.getBoundingClientRect();
          const view = clip?.getBoundingClientRect();
          const top = Math.max(view?.top ?? 0, 0) - rect.top;
          const bottom =
            Math.min(view?.bottom ?? window.innerHeight, window.innerHeight) -
            rect.top;
          const from = Math.max(0, rowAt(offsets, top) - current.overscan);
          const to = Math.min(
            count,
            rowAt(offsets, Math.max(top, bottom)) + 1 + current.overscan,
          );
          if (`${from}:${to}` === last) return;
          last = `${from}:${to}`;
          Queue.offerUnsafe(queue, { from, to });
        };
        const schedule = () => {
          if (!frame) frame = requestAnimationFrame(update);
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            update();
            // Capture sees scrolls of any ancestor, not just the window.
            window.addEventListener("scroll", schedule, {
              capture: true,
              passive: true,
            });
            window.addEventListener("resize", schedule, { passive: true });
          }),
          () =>
            Effect.sync(() => {
              cancelAnimationFrame(frame);
              window.removeEventListener("scroll", schedule, { capture: true });
              window.removeEventListener("resize", schedule);
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            current = next;
            offsets = rowOffsets(next.count, next.gaps);
            update();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

// =============================================================================
// Lines view: the default `DiffView`
// =============================================================================

const TONES = {
  context: { row: "", gutter: "", sign: "", symbol: "" },
  add: {
    row: "bg-kumo-success-tint",
    gutter: "bg-kumo-success-tint",
    sign: "text-kumo-success",
    symbol: "+",
  },
  del: {
    row: "bg-kumo-danger-tint",
    gutter: "bg-kumo-danger-tint",
    sign: "text-kumo-danger",
    symbol: "-",
  },
} as const;

const MARK = {
  add: "rounded-xs bg-kumo-success/20 text-kumo-success",
  del: "rounded-xs bg-kumo-danger/20 text-kumo-danger",
} as const;

const FOCUS_RING =
  "focus-visible:ring-2 focus-visible:ring-kumo-brand focus-visible:outline-none focus-visible:ring-inset";

interface RowContext<M> {
  h: Html.H<M>;
  digits: number;
  labels: ArtifactsLabels;
  htmlFor: (line: DiffLine) => HastNode | null;
  rangesFor: (line: DiffLine, pair: DiffLine | null) => readonly DiffRange[];
  expand: (gap: number, direction: "up" | "down" | "all") => M;
}

function LineCode<M>(
  line: DiffLine,
  pair: DiffLine | null,
  context: RowContext<M>,
) {
  const { h, labels } = context;
  const html = context.htmlFor(line);
  const ranges = line.type === "context" ? [] : context.rangesFor(line, pair);
  const mark = line.type === "add" ? MARK.add : MARK.del;
  const cue =
    line.type === "add"
      ? labels.lineAdded
      : line.type === "del"
        ? labels.lineRemoved
        : null;
  return (
    h.span
      .class("pr-4 text-kumo-default")
      // Inline too: Kumo's standalone CSS has no `whitespace-pre`.
      .style({ whiteSpace: "pre" })
      .children(
        cue ? h.span.class("sr-only").children(`${cue} `) : null,
        html !== null
          ? h.span
              .class("kumo-shiki")
              .children(
                hastView(
                  h,
                  html,
                  ranges.length ? { ranges, className: mark, at: 0 } : null,
                ),
              )
          : ranges.length
            ? (markText(h, line.text, ranges, mark) as any)
            : line.text,
      )
  );
}

function LineNumber<M>(h: Html.H<M>, value: number | null, digits: number) {
  return h.span
    .class("shrink-0 px-2 text-right text-kumo-subtle")
    .style({ width: `${digits + 2}ch` })
    .children(value === null ? "" : String(value));
}

/** Line numbers stay put while the code scrolls sideways under them. */
function Gutter<M>(h: Html.H<M>, tone: string, ...children: unknown[]) {
  return h.span
    .class("sticky left-0 z-[1] flex shrink-0 bg-kumo-base select-none")
    .children(h.span.class(cn("flex", tone)).children(...(children as any[])));
}

function Sign<M>(h: Html.H<M>, type: DiffLineType) {
  return h.span
    .attr("aria-hidden", "true")
    .class(cn("w-5 shrink-0 text-center", TONES[type].sign))
    .children(TONES[type].symbol);
}

function GapRow<M>(
  row: Extract<DiffRow, { kind: "gap" }>,
  context: RowContext<M>,
  width: string,
  controls = true,
) {
  const { h, labels, expand } = context;
  const expandable = controls && (row.up || row.down);
  return h.div
    .attrs({
      "data-diff-gap": "",
      "aria-hidden": controls ? undefined : "true",
    })
    .class(
      "flex items-center border-y border-kumo-hairline bg-kumo-elevated text-kumo-subtle",
    )
    .style({ height: `${GAP_HEIGHT}px` })
    .children(
      controls
        ? h.div
            .attr("data-diff-gap-content", "")
            .class(
              "sticky left-0 z-[1] flex h-full items-center bg-kumo-elevated",
            )
            .style({ maxWidth: "100cqi" })
            .children(
              h.span
                .class("flex h-full shrink-0 items-center gap-0.5 px-1")
                .style({ width })
                .children(
                  expandable && row.down
                    ? Button(h, {
                        size: "xs",
                        variant: "ghost",
                        shape: "square",
                        icon: ArrowLineDownIcon,
                        title: labels.expandDown,
                        onClick: expand(row.gap, "down"),
                      })
                    : null,
                  expandable && row.up
                    ? Button(h, {
                        size: "xs",
                        variant: "ghost",
                        shape: "square",
                        icon: ArrowLineUpIcon,
                        title: labels.expandUp,
                        onClick: expand(row.gap, "up"),
                      })
                    : null,
                  expandable && row.hidden > EXPAND_STEP
                    ? Button(h, {
                        size: "xs",
                        variant: "ghost",
                        shape: "square",
                        icon: ArrowsOutLineVerticalIcon,
                        title: labels.expandAll,
                        onClick: expand(row.gap, "all"),
                      })
                    : null,
                ),
              h.span
                .class("truncate px-2")
                .style({ whiteSpace: "pre" })
                .children(row.header ?? labels.hiddenLines(row.hidden)),
            )
        : null,
    );
}

function UnifiedRow<M>(row: DiffRow, context: RowContext<M>) {
  const { h, digits } = context;
  if (row.kind === "gap") {
    return GapRow(row, context, `calc(${2 * (digits + 2)}ch + 1.25rem)`);
  }
  if (row.kind !== "line") return null;
  const { line } = row;
  const tone = TONES[line.type];
  return h.div
    .class(cn("flex", tone.row))
    .style({ height: `${LINE_HEIGHT}px` })
    .children(
      Gutter(
        h,
        tone.gutter,
        LineNumber(h, line.oldNumber, digits),
        LineNumber(h, line.newNumber, digits),
        Sign(h, line.type),
      ),
      LineCode(line, row.pair, context),
    );
}

// 10×10px tile divides the 20px row height evenly so consecutive empty rows
// join with zero seams at 1× and 2× DPR.
const SPLIT_EMPTY_HATCH =
  "linear-gradient(-45deg, var(--color-kumo-hairline) 0, var(--color-kumo-hairline) 0.5px, transparent 0.5px, transparent calc(50% - 0.5px), var(--color-kumo-hairline) calc(50% - 0.5px), var(--color-kumo-hairline) calc(50% + 0.5px), transparent calc(50% + 0.5px), transparent calc(100% - 0.5px), var(--color-kumo-hairline) calc(100% - 0.5px), var(--color-kumo-hairline) 100%)";
const SPLIT_EMPTY_HATCH_SIZE = "10px 10px";

function SplitHalf<M>(
  row: DiffRow,
  side: "old" | "new",
  context: RowContext<M>,
) {
  const { h, digits } = context;
  if (row.kind === "gap") {
    return GapRow(
      row,
      context,
      `calc(${digits + 2}ch + 1.25rem)`,
      side === "old",
    );
  }
  if (row.kind !== "split") return null;
  const line = side === "old" ? row.left : row.right;
  if (!line) {
    return h.div
      .attrs({ "aria-hidden": "true", "data-diff-empty": "" })
      .class("bg-kumo-base")
      .style({
        height: `${LINE_HEIGHT}px`,
        backgroundImage: SPLIT_EMPTY_HATCH,
        backgroundSize: SPLIT_EMPTY_HATCH_SIZE,
      });
  }
  const pair = side === "old" ? row.right : row.left;
  const tone = TONES[line.type];
  return h.div
    .class(cn("flex", tone.row))
    .style({ height: `${LINE_HEIGHT}px` })
    .children(
      Gutter(
        h,
        tone.gutter,
        LineNumber(h, side === "old" ? line.oldNumber : line.newNumber, digits),
        Sign(h, line.type),
      ),
      LineCode(
        line,
        line.type === "context" || pair?.type === "context" ? null : pair,
        context,
      ),
    );
}

function DiffNote<M>(h: Html.H<M>, children: string) {
  return h.p
    .class(
      "border-b border-kumo-hairline bg-kumo-recessed px-3 py-1.5 text-xs text-kumo-subtle",
    )
    .children(children);
}

function DiffPlaceholder<M>(h: Html.H<M>, children: string) {
  return h.p
    .class("px-4 py-6 text-center text-sm text-kumo-subtle")
    .children(children);
}

/** Stands in for the rows outside the window, at their height. */
const spacer = <M>(h: Html.H<M>, height: number) =>
  height > 0
    ? h.div
        .attr("aria-hidden", "true")
        .style({ height: `${height}px`, contain: "strict" })
    : null;

function lastNumber(diff: ParsedFileDiff | null) {
  const hunk = diff?.hunks[diff.hunks.length - 1];
  return hunk
    ? Math.max(hunk.oldStart + hunk.oldLines, hunk.newStart + hunk.newLines)
    : 0;
}

// Parsed diffs, source lines and highlight chunks, by the props that make
// them, so each render of a file reuses them (React's `useMemo`).
const LEAF = Symbol("leaf");
const SOURCE_CACHE_SIZE = 64;
let sources = new Map<unknown, any>();
let sourceCount = 0;

function cachedSource<T>(keys: readonly unknown[], make: () => T): T {
  let node: Map<unknown, any> | undefined = sources;
  for (const key of keys) node = node?.get(key);
  if (node?.has(LEAF)) return node.get(LEAF);
  if (++sourceCount > SOURCE_CACHE_SIZE) {
    sources = new Map();
    sourceCount = 1;
  }
  node = sources;
  for (const key of keys) {
    let next: Map<unknown, any> | undefined = node.get(key);
    if (!next) {
      next = new Map();
      node.set(key, next);
    }
    node = next;
  }
  const value = make();
  node.set(LEAF, value);
  return value;
}

// Removed lines are stable objects of a cached diff, so they key the cache.
const words = new WeakMap<DiffLine, WordDiffRanges>();

const DiffMode = Schema.Literals(["unified", "split"]);

const LinesProps = Schema.Struct({
  path: Schema.String,
  status: Schema.Literals(["added", "modified", "deleted", "renamed"]),
  kind: Schema.optional(Schema.Literals(["text", "binary", "too_large"])),
  patch: Schema.optional(Schema.String),
  oldContents: Schema.optional(Schema.String),
  newContents: Schema.optional(Schema.String),
  oldMode: Schema.optional(Schema.NullOr(Schema.String)),
  newMode: Schema.optional(Schema.NullOr(Schema.String)),
  approximate: Schema.optional(Schema.Boolean),
  mode: DiffMode,
  highlight: Schema.Boolean,
  labels: Schema.Any,
});
type LinesProps = typeof LinesProps.Type;

const LinesModel = Schema.Struct({
  expansions: Schema.Record(
    Schema.String,
    Schema.Struct({
      fromStart: Schema.Number,
      fromEnd: Schema.Number,
      /** Expand all: React's `fromStart: Infinity`. */
      all: Schema.Boolean,
    }),
  ),
  /** The rows rendered while virtual, `[from, to)`. */
  window: Schema.Struct({ from: Schema.Number, to: Schema.Number }),
});
type LinesModel = typeof LinesModel.Type;

const LinesMessage = UiSchema.TaggedEnum({
  ChangedSource: {},
  ChangedWindow: { from: Schema.Number, to: Schema.Number },
  Expanded: {
    gap: Schema.Number,
    direction: Schema.Literals(["up", "down", "all"]),
  },
});

function linesSource(p: LinesProps) {
  const kind = p.kind ?? "text";
  return cachedSource([kind, p.patch, p.oldContents, p.newContents], () => {
    const { patch, oldContents, newContents } = p;
    const diff =
      kind !== "text"
        ? null
        : patch
          ? (parseUnifiedPatch(patch)[0] ?? null)
          : oldContents === undefined && newContents === undefined
            ? null
            : computeFileDiff(oldContents ?? "", newContents ?? "");
    const oldLines =
      oldContents === undefined ? null : splitText(oldContents).lines;
    const newLines =
      newContents === undefined ? null : splitText(newContents).lines;
    const hunks = diff?.hunks ?? [];
    const sparse = !patch || patch.length <= MAX_HIGHLIGHT_CHARS;
    const fits = (text: string | undefined, lines: readonly string[] | null) =>
      text === undefined
        ? sparse
        : text.length <= MAX_HIGHLIGHT_CHARS &&
          (lines?.length ?? 0) <= MAX_LINES;
    return {
      diff,
      oldLines,
      newLines,
      sides: {
        old: createSide(fits(oldContents, oldLines), oldLines, hunks, "old"),
        new: createSide(fits(newContents, newLines), newLines, hunks, "new"),
      },
    };
  });
}

/** The rows of one render: what `view` draws and what highlighting asks for. */
function linesLayout(p: LinesProps, model: LinesModel) {
  const source = linesSource(p);
  const expansions = new Map<number, Expansion>(
    Object.entries(model.expansions).map(([gap, expansion]) => [
      Number(gap),
      {
        fromStart: expansion.all
          ? Number.POSITIVE_INFINITY
          : expansion.fromStart,
        fromEnd: expansion.fromEnd,
      },
    ]),
  );
  const rows = source.diff
    ? buildRows(source.diff, p.mode, expansions, source)
    : [];
  const gaps = rows.flatMap((row, i) => (row.kind === "gap" ? [i] : []));
  const offsets = rowOffsets(rows.length, gaps);
  const virtual = rows.length > VIRTUALIZE_ROWS;
  const count = rows.length;
  const first = virtual ? Math.min(model.window.from, count) : 0;
  const last = virtual ? Math.min(model.window.to, count) : count;
  const visible = virtual ? rows.slice(first, last) : rows;
  const lang = codeLanguage(p.path);
  const { sides } = source;
  const find = (line: DiffLine) => {
    if (!lang) return null;
    if (line.type === "del") return locate(sides.old, lang, line.oldNumber!);
    if (line.type === "add") return locate(sides.new, lang, line.newNumber!);
    return (
      locate(sides.new, lang, line.newNumber!) ??
      locate(sides.old, lang, line.oldNumber!)
    );
  };
  return {
    source,
    rows,
    gaps,
    offsets,
    virtual,
    first,
    last,
    visible,
    lang,
    find,
  };
}

/** The highlight chunks of the rows on screen. */
function visibleChunks(p: LinesProps, model: LinesModel) {
  const layout = linesLayout(p, model);
  const { lang } = layout;
  if (!p.highlight || !lang) return [];
  const chunks = new Map<string, Chunk>();
  for (const row of layout.visible) {
    for (const line of row.kind === "line"
      ? [row.line]
      : row.kind === "split"
        ? [row.left, row.right]
        : []) {
      const found = line && layout.find(line);
      if (found) chunks.set(found.chunk.key, found.chunk);
    }
  }
  return [...chunks.values()].map(({ key, text, lead, count }) => ({
    lang,
    key,
    text,
    lead,
    count,
  }));
}

/** The stateful diff lines: hunk expansion, the row window and highlighted chunks. */
export const ArtifactsDiffLinesComponent = Html.component({
  name: "ArtifactsDiffLines",
  props: LinesProps,
  model: LinesModel,
  message: LinesMessage,
  restore: false,
  queries: {
    chunks: {
      queryMany: HighlightDiffChunk,
      args: ({ props, model }) => visibleChunks(props, model),
    },
  },
})
  .make({
    init: () => ({ expansions: {}, window: { from: 0, to: INITIAL_ROWS } }),
    onPropsChange: (props, previous) =>
      props.kind !== previous.kind ||
      props.patch !== previous.patch ||
      props.oldContents !== previous.oldContents ||
      props.newContents !== previous.newContents
        ? LinesMessage.ChangedSource()
        : undefined,
    update: {
      ChangedSource: ($) => $.evolve({ expansions: {} }),
      ChangedWindow: ($, { from, to }) => $.evolve({ window: { from, to } }),
      Expanded: ($, { gap, direction }) => {
        const current = $.model.expansions[String(gap)] ?? {
          fromStart: 0,
          fromEnd: 0,
          all: false,
        };
        return $.evolve({
          expansions: {
            ...$.model.expansions,
            [String(gap)]:
              direction === "all"
                ? { fromStart: 0, fromEnd: 0, all: true }
                : direction === "up"
                  ? { ...current, fromEnd: current.fromEnd + EXPAND_STEP }
                  : { ...current, fromStart: current.fromStart + EXPAND_STEP },
          },
        });
      },
    },
    view: (h, model) => {
      const p = h.props;
      const labels = p.labels as ArtifactsLabels;
      const layout = linesLayout(p, model);
      const { diff, oldLines, newLines } = layout.source;
      const { rows, visible, first, last, offsets, virtual } = layout;
      const highlighted = new Map<string, HighlightedLines>();
      for (const { args, result } of h.queries.chunks) {
        if (AsyncResult.isSuccess(result))
          highlighted.set(args.key, result.value as HighlightedLines);
      }
      const context: RowContext<typeof LinesMessage.Type> = {
        h,
        digits: String(
          Math.max(
            oldLines?.length ?? 0,
            newLines?.length ?? 0,
            lastNumber(diff),
          ),
        ).length,
        labels,
        htmlFor: (line) => {
          const found = p.highlight && layout.find(line);
          if (!found || found.long) return null;
          return highlighted.get(found.chunk.key)?.[found.index] ?? null;
        },
        rangesFor: (line, pair) => {
          if (!pair) return [];
          const removed = line.type === "del" ? line : pair;
          const added = line.type === "del" ? pair : line;
          let ranges = words.get(removed);
          if (!ranges) {
            ranges = computeWordDiffRanges(removed.text, added.text);
            words.set(removed, ranges);
          }
          return line.type === "del" ? ranges.oldRanges : ranges.newRanges;
        },
        expand: (gap, direction) => LinesMessage.Expanded({ gap, direction }),
      };

      const kind = p.kind ?? "text";
      const approximate = Boolean(p.approximate || diff?.approximate);
      const binary = kind === "binary" || Boolean(diff?.binary);
      let placeholder: string | null = null;
      if (binary) placeholder = labels.diffBinary;
      else if (kind === "too_large") placeholder = labels.diffTooLarge;
      else if (!diff?.hunks.length) {
        const oldMode = p.oldMode ?? diff?.oldMode;
        const newMode = p.newMode ?? diff?.newMode;
        placeholder =
          oldMode && newMode && oldMode !== newMode
            ? labels.diffModeOnly(oldMode, newMode)
            : p.status === "renamed"
              ? labels.diffRenameOnly
              : labels.diffEmpty;
      }
      if (placeholder) {
        return h.div
          .attr("data-artifacts-part", "diff-lines")
          .children(DiffPlaceholder(h, placeholder));
      }

      const name = baseName(p.path);
      const top = virtual ? offsets[first]! : 0;
      const bottom = virtual ? offsets[rows.length]! - offsets[last]! : 0;
      const body = () => {
        const group = h.div
          .attrs({
            role: "group",
            "aria-label": labels.changesTo(name),
            // A scrolling region must take focus so keyboard users can scroll it.
            tabindex: "0",
          })
          .class(
            cn(
              p.mode === "split"
                ? "font-mono text-xs leading-5 @max-[640px]/artifacts:overflow-x-auto"
                : "overflow-x-auto font-mono text-xs leading-5",
              FOCUS_RING,
            ),
          );
        return (
          virtual
            ? group.onMount(
                WatchRows({
                  count: rows.length,
                  gaps: layout.gaps,
                  overscan:
                    p.mode === "split"
                      ? OVERSCAN_ROWS_SPLIT
                      : OVERSCAN_ROWS_UNIFIED,
                }).pipe(
                  Mount.map(({ from, to }) =>
                    LinesMessage.ChangedWindow({ from, to }),
                  ),
                ),
              )
            : group
        ) as typeof group;
      };
      return h.div.attr("data-artifacts-part", "diff-lines").children(
        approximate ? DiffNote(h, labels.approximateDiffNote) : null,
        p.mode === "split"
          ? body().children(
              h.div
                .class("grid grid-cols-2 @max-[640px]/artifacts:min-w-[34rem]")
                .children(
                  ...(["old", "new"] as const).map((side) =>
                    h.div
                      .key(side)
                      .attrs({
                        role: "group",
                        "aria-label":
                          side === "old"
                            ? labels.diffOldSide(name)
                            : labels.diffNewSide(name),
                        tabindex: "0",
                      })
                      .class(
                        cn(
                          "min-w-0 overflow-x-auto",
                          side === "new" && "border-l border-kumo-hairline",
                          FOCUS_RING,
                        ),
                      )
                      .style({
                        contain: "content",
                        containerType: "inline-size",
                      })
                      .children(
                        h.div
                          .class("w-max min-w-full")
                          .children(
                            spacer(h, top),
                            ...visible.map((row) =>
                              SplitHalf(row, side, context),
                            ),
                            spacer(h, bottom),
                          ),
                      ),
                  ),
                ),
            )
          : body()
              .style({ contain: "content", containerType: "inline-size" })
              .children(
                h.div
                  .class("w-max min-w-full")
                  .children(
                    spacer(h, top),
                    ...visible.map((row) => UnifiedRow(row, context)),
                    spacer(h, bottom),
                  ),
              ),
      );
    },
  })
  .pipe(Component.provide(HighlightDiffChunk.layer));

const defined = <T extends object>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;

export interface ArtifactsDiffLinesProps extends ArtifactsRenderDiffInput {
  /** Default `ARTIFACTS_DEFAULT_LABELS`. */
  labels?: ArtifactsLabels | undefined;
  /**
   * Highlight the code with Shiki. React highlights inside a `ShikiProvider`,
   * which `ArtifactsDiff` and `ArtifactsDiffList` set up. Default `false`.
   */
  highlight?: boolean | undefined;
  /** Tells several files' lines under one parent apart. Defaults to the path. */
  key?: string | undefined;
}

/**
 * The built-in diff lines for one file, and `DiffView`'s default: split or
 * unified rows, hunk expansion when both full texts are known, word
 * highlights, and syntax highlighting with `highlight`. Long files render
 * only the rows near the viewport.
 */
export const ArtifactsDiffLines = <M>(
  h: Html.H<M>,
  input: ArtifactsDiffLinesProps,
) =>
  ArtifactsDiffLinesComponent(h, {
    key: input.key ?? input.path,
    props: defined({
      path: input.path,
      status: input.status,
      kind: input.kind,
      patch: input.patch,
      oldContents: input.oldContents,
      newContents: input.newContents,
      oldMode: input.oldMode,
      newMode: input.newMode,
      approximate: input.approximate,
      mode: input.mode,
      highlight: input.highlight ?? false,
      labels: input.labels ?? ARTIFACTS_DEFAULT_LABELS,
    }) as never,
  });

/**
 * The default diff lines. Views that draw diffs take an optional
 * `renderDiff` to override it, such as with another diff library; the
 * root's `renderDiff` sets it for the whole block.
 */
export const DiffView: ArtifactsRender<ArtifactsRenderDiffInput> =
  ArtifactsDiffLines;

// =============================================================================
// File header, single-file diff and multi-file list
// =============================================================================

function DiffStatsText<M>(
  h: Html.H<M>,
  labels: ArtifactsLabels,
  additions: number,
  deletions: number,
) {
  return h.span
    .class("shrink-0 font-mono text-xs tabular-nums")
    .children(
      h.span
        .attr("aria-hidden", "true")
        .class("text-kumo-success")
        .children("+", additions.toLocaleString("en-US")),
      " ",
      h.span
        .attr("aria-hidden", "true")
        .class("text-kumo-danger")
        .children("−", deletions.toLocaleString("en-US")),
      h.span.class("sr-only").children(labels.diffStats(additions, deletions)),
    );
}

function DiffFileName<M>(
  h: Html.H<M>,
  labels: ArtifactsLabels,
  path: string,
  oldPath: string | undefined,
) {
  const renamed = oldPath !== undefined && oldPath !== path;
  return h.span
    .class("min-w-0 truncate font-mono text-xs")
    .attr("title", renamed ? labels.renamedFrom(oldPath) : undefined)
    .children(
      ...(renamed
        ? [
            h.span.class("text-kumo-subtle").children(oldPath),
            h.span
              .attr("aria-hidden", "true")
              .class("text-kumo-subtle")
              .children(" → "),
            h.span
              .class("sr-only")
              .children(`, ${labels.renamedFrom(oldPath)}, `),
          ]
        : []),
      path,
    );
}

function DiffBadges<M>(
  h: Html.H<M>,
  labels: ArtifactsLabels,
  approximate: boolean,
) {
  if (!approximate) return null;
  return Badge(h, {
    variant: "secondary",
    // Two text nodes, as React writes them; the browser shapes them apart.
    children: ["≈ ", labels.approximateDiff],
  });
}

function DiffOptionsMenu<M>(
  h: Html.H<M>,
  {
    labels,
    mode,
    onModeChange,
    anyExpanded,
    onExpandAll,
    onCollapseAll,
  }: {
    labels: ArtifactsLabels;
    mode: ArtifactsDiffMode;
    onModeChange: (mode: ArtifactsDiffMode) => M | undefined;
    anyExpanded?: boolean | undefined;
    onExpandAll?: M | undefined;
    onCollapseAll?: M | undefined;
  },
) {
  const canToggleFiles =
    onExpandAll !== undefined && onCollapseAll !== undefined;
  return DropdownMenu.Root(h, {
    key: "diff-options",
    children: (menu) => [
      // React's titled Button as the trigger: one button that opens the menu
      // and shows the title as a tooltip.
      tooltipTrigger(
        h,
        DropdownMenu.Trigger(h, menu, {
          render: Button(h, {
            size: "sm",
            shape: "square",
            variant: "ghost",
            icon: Icon(h, DotsThreeIcon, { weight: "bold" }),
            "aria-label": labels.diffOptions,
          }) as never,
        }) as never,
        labels.diffOptions,
      ),
      DropdownMenu.Content(h, menu, {
        children: [
          DropdownMenu.RadioGroup(h, menu, {
            value: mode,
            onValueChange: (value) =>
              onModeChange(value === "split" ? "split" : "unified"),
            children: () => [
              DropdownMenu.RadioItem(h, menu, {
                value: "unified",
                children: () => [
                  labels.diffUnified,
                  DropdownMenu.RadioItemIndicator(h, menu),
                ],
              }),
              DropdownMenu.RadioItem(h, menu, {
                value: "split",
                children: () => [
                  labels.diffSplit,
                  DropdownMenu.RadioItemIndicator(h, menu),
                ],
              }),
            ],
          }),
          canToggleFiles ? DropdownMenu.Separator(h, menu) : null,
          canToggleFiles
            ? DropdownMenu.Item(h, menu, {
                onClick: anyExpanded ? onCollapseAll : onExpandAll,
                children: anyExpanded
                  ? labels.collapseAllFiles
                  : labels.expandAllFiles,
              })
            : null,
        ],
      }),
    ],
  });
}

const HEADER =
  "sticky top-0 z-10 flex min-h-10 items-center gap-2 bg-kumo-elevated px-4 py-1.5 text-kumo-default";

/** What views that draw file headers take on top: copy, custom diff lines and icons. */
export interface ArtifactsDiffViewOptions {
  /** Default `ARTIFACTS_DEFAULT_LABELS`. */
  labels?: ArtifactsLabels | undefined;
  /** Draws each file's diff lines instead of `DiffView`. */
  renderDiff?: ArtifactsRender<ArtifactsRenderDiffInput> | undefined;
  /** Custom file icons (React's `FileIconView`). */
  renderFileIcon?: ArtifactsRender<string> | undefined;
  /** Previews whose `icon` applies to matching files. */
  previews?: readonly ArtifactsPreview[] | undefined;
}

export interface ArtifactsDiffProps<M>
  extends
    Omit<ArtifactsRenderDiffInput, "mode" | "onModeChange">,
    ArtifactsDiffViewOptions {
  /** Layout mode. Default `"split"`. */
  mode?: ArtifactsDiffMode | undefined;
  /** Shows the Unified/Split switch. Returns the caller's message. */
  onModeChange?: ((mode: ArtifactsDiffMode) => M | undefined) | undefined;
  className?: string | undefined;
}

/**
 * One file's diff in a card: a sticky header with the path and counts, the
 * Unified/Split switch when `onModeChange` is given, and the lines from
 * `renderDiff` (`DiffView` by default).
 */
export const ArtifactsDiff = <M>(
  h: Html.H<M>,
  {
    className,
    mode = "split",
    labels = ARTIFACTS_DEFAULT_LABELS,
    renderDiff,
    renderFileIcon,
    previews,
    onModeChange,
    ...input
  }: ArtifactsDiffProps<M>,
) => {
  const lang = codeLanguage(input.path);
  const lines = renderDiff
    ? renderDiff(h, { ...input, mode, onModeChange })
    : ArtifactsDiffLines(h, {
        ...input,
        mode,
        labels,
        highlight: Boolean(lang),
      });
  return h.div
    .attr("data-artifacts-part", "diff")
    .class(cn("rounded-lg border border-kumo-hairline bg-kumo-base", className))
    .children(
      h.div
        .class(cn(HEADER, "rounded-t-lg border-b border-kumo-hairline"))
        .children(
          ArtifactsFileIcon(h, { path: input.path, renderFileIcon, previews }),
          DiffFileName(h, labels, input.path, input.oldPath),
          input.additions !== undefined && input.deletions !== undefined
            ? DiffStatsText(h, labels, input.additions, input.deletions)
            : null,
          DiffBadges(h, labels, Boolean(input.approximate)),
          onModeChange
            ? h.span
                .class("ml-auto")
                .children(DiffOptionsMenu(h, { labels, mode, onModeChange }))
            : null,
        ),
      lines as any,
    );
};

/** Lists with more files than this mount only the files near the viewport. */
const VIRTUALIZE_FILES = 20;
const AUTO_EXPAND_LIST_SIZE = 10;
const AUTO_EXPAND_FILES = 5;
/** A file counts as small enough to open by itself up to this many changed lines. */
const SMALL_FILE_LINES = 400;
const HEADER_HEIGHT = 41;

function initiallyExpanded(files: readonly ArtifactsDiffFile[]) {
  const open = new Set<string>();
  if (files.length > AUTO_EXPAND_LIST_SIZE) return open;
  for (const file of files) {
    if (open.size >= AUTO_EXPAND_FILES) break;
    if (
      file.kind === "text" &&
      !file.isBinary &&
      file.additions + file.deletions <= SMALL_FILE_LINES
    ) {
      open.add(file.path);
    }
  }
  return open;
}

export interface ArtifactsDiffToolbarProps<M> {
  files: readonly ArtifactsDiffFile[];
  stats?: ArtifactsDiffStats | undefined;
  truncated?: boolean | undefined;
  omittedFiles?: number | undefined;
  mode: ArtifactsDiffMode;
  /** Returns the caller's message. */
  onModeChange?: ((mode: ArtifactsDiffMode) => M | undefined) | undefined;
  anyExpanded: boolean;
  onExpandAll?: M | undefined;
  onCollapseAll?: M | undefined;
  /** Optional leading content, such as Compare's Files changed / Commits tabs. */
  leading?: View.Input<M, any> | undefined;
  /** Hide diff-only controls while keeping `leading` rendered. */
  hideControls?: boolean | undefined;
  className?: string | undefined;
  /** Default `ARTIFACTS_DEFAULT_LABELS`. */
  labels?: ArtifactsLabels | undefined;
}

/**
 * Single flush hairline toolbar for diff views: optional leading tabs,
 * changed-file count and diff stats, and a Diff options overflow menu
 * (Unified/Split radio group and Collapse/Expand all).
 */
export const ArtifactsDiffToolbar = <M>(
  h: Html.H<M>,
  {
    files,
    stats,
    truncated,
    omittedFiles,
    mode,
    onModeChange,
    anyExpanded,
    onExpandAll,
    onCollapseAll,
    leading,
    hideControls = false,
    className,
    labels = ARTIFACTS_DEFAULT_LABELS,
  }: ArtifactsDiffToolbarProps<M>,
) => {
  const hasLeading = leading !== undefined && leading !== null;
  const totals = stats ?? {
    filesChanged: files.length,
    additions: files.reduce((sum, file) => sum + file.additions, 0),
    deletions: files.reduce((sum, file) => sum + file.deletions, 0),
  };
  // Loader stats cover only the files listed, so a truncated list never
  // claims to be the whole change.
  const fileCount = !truncated
    ? labels.filesChanged(totals.filesChanged)
    : omittedFiles
      ? labels.filesChanged(files.length + omittedFiles)
      : labels.filesChangedAtLeast(files.length);

  return h.div
    .attr("data-artifacts-part", "diff-toolbar")
    .class(
      cn(
        "flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-kumo-hairline px-4",
        !hasLeading && "py-1.5",
        className,
      ),
    )
    .children(
      leading as any,
      !hideControls
        ? h.div
            .class(
              cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1.5",
                hasLeading
                  ? "ml-auto py-1.5 @max-[640px]/artifacts:ml-0 @max-[640px]/artifacts:w-full"
                  : "min-w-0 flex-1",
              ),
            )
            .children(
              h.span
                .class("text-xs font-medium text-kumo-default")
                .children(fileCount),
              DiffStatsText(h, labels, totals.additions, totals.deletions),
              h.span
                .class(
                  cn(
                    "flex items-center gap-2",
                    hasLeading ? "@max-[640px]/artifacts:ml-auto" : "ml-auto",
                  ),
                )
                .children(
                  DiffOptionsMenu(h, {
                    labels,
                    mode,
                    onModeChange: (next) => onModeChange?.(next),
                    ...(files.length > 0 && {
                      anyExpanded,
                      onExpandAll,
                      onCollapseAll,
                    }),
                  }),
                ),
            )
        : null,
    );
};

function estimateHeight(file: ArtifactsDiffFile, expanded: boolean) {
  if (!expanded) return HEADER_HEIGHT;
  if (file.kind !== "text") return HEADER_HEIGHT + 80;
  return HEADER_HEIGHT + (file.additions + file.deletions + 8) * LINE_HEIGHT;
}

function diffInput(
  file: ArtifactsDiffFile,
  mode: ArtifactsDiffMode,
  onModeChange: (mode: ArtifactsDiffMode) => unknown,
): ArtifactsRenderDiffInput {
  return {
    path: file.path,
    oldPath: file.oldPath,
    status: file.status,
    kind: file.isBinary ? "binary" : file.kind,
    patch: file.patch,
    oldContents: file.oldFile?.contents,
    newContents: file.newFile?.contents,
    oldMode: file.oldMode,
    newMode: file.newMode,
    additions: file.additions,
    deletions: file.deletions,
    approximate: file.approximate,
    mode,
    onModeChange,
  };
}

function DiffFileCard<M>(
  h: Html.H<M>,
  {
    file,
    expanded,
    isLast,
    onToggle,
    mode,
    onModeChange,
    options,
  }: {
    file: ArtifactsDiffFile;
    expanded: boolean;
    isLast: boolean;
    onToggle: M;
    mode: ArtifactsDiffMode;
    onModeChange: (mode: ArtifactsDiffMode) => M;
    options: ArtifactsDiffViewOptions;
  },
) {
  const labels = options.labels ?? ARTIFACTS_DEFAULT_LABELS;
  const bodyId = h.id(`diff-file:${file.path}`);
  const input = diffInput(file, mode, onModeChange);
  return h.div
    .attr("data-artifacts-part", "diff-file")
    .class("bg-kumo-base")
    .children(
      h.div
        .class(
          cn(HEADER, (expanded || !isLast) && "border-b border-kumo-hairline"),
        )
        .children(
          h.button
            .attrs({
              type: "button",
              "aria-expanded": expanded ? "true" : "false",
              "aria-controls": expanded ? bodyId : undefined,
            })
            .on("click", onToggle)
            .class(
              cn(
                "flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm text-left",
                FOCUS_RING,
              ),
            )
            .children(
              Icon(h, expanded ? CaretDownIcon : CaretRightIcon, {
                className: "shrink-0 text-kumo-subtle",
              }).attr("aria-hidden", "true"),
              ArtifactsFileIcon(h, {
                path: file.path,
                renderFileIcon: options.renderFileIcon,
                previews: options.previews,
              }),
              DiffFileName(h, labels, file.path, file.oldPath),
            ),
          DiffBadges(h, labels, Boolean(file.approximate)),
          DiffStatsText(h, labels, file.additions, file.deletions),
        ),
      expanded
        ? h.div
            .id(bodyId)
            // React writes `class=""` for the last file.
            .attr("class", cn(!isLast && "border-b border-kumo-hairline"))
            .children(
              (options.renderDiff
                ? options.renderDiff(h, input)
                : ArtifactsDiffLines(h, {
                    ...input,
                    labels,
                    highlight: true,
                  })) as any,
            )
        : null,
    );
}

/**
 * What `ArtifactsDiffList` and `ArtifactsDiffBrowser` take instead of React's
 * imperative handle (`scrollToPath`, `expandAll`, `collapseAll`): pass a new
 * `id` to apply it once.
 */
export type ArtifactsDiffListRequest =
  | { readonly id: number; readonly action: "expandAll" | "collapseAll" }
  | {
      readonly id: number;
      readonly action: "scrollToPath";
      readonly path: string;
    };

/**
 * Opens a file's card when the list is virtual or a jump targets it: reports
 * whether the card is near the viewport (and its height while it is drawn),
 * and scrolls it into view when `jump` changes.
 */
const ObserveDiffFile = Mount.makeStream(
  "KumoArtifactsDiffFile",
  { args: { virtual: Schema.Boolean, jump: Schema.Number } },
  (element: HTMLElement, args, changes) =>
    Stream.callback<{ readonly near: boolean; readonly height: number | null }>(
      Effect.fnUntraced(function* (queue) {
        let stop: (() => void) | null = null;
        const observe = (virtual: boolean) => {
          stop?.();
          stop = null;
          const list = element.parentElement;
          if (!virtual || !list || typeof IntersectionObserver === "undefined")
            return;
          const intersection = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                Queue.offerUnsafe(queue, {
                  near: entry.isIntersecting,
                  height: element.firstElementChild
                    ? element.getBoundingClientRect().height
                    : null,
                });
              }
            },
            {
              root: isOverflowScrollableY(list) ? list : scrollParent(list),
              rootMargin: "1200px 0px",
            },
          );
          intersection.observe(element);
          stop = () => intersection.disconnect();
        };
        const jump = (at: number) => {
          if (at) scrollElementIntoContainer(element, { block: "start" });
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            observe(args.virtual);
            jump(args.jump);
          }),
          () => Effect.sync(() => stop?.()),
        );
        let current = args;
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            if (next.virtual !== current.virtual) observe(next.virtual);
            if (next.jump !== current.jump) jump(next.jump);
            current = next;
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

const ListProps = Schema.Struct({
  files: Schema.Array(Schema.Any),
  mode: Schema.optional(DiffMode),
  defaultMode: DiffMode,
  stats: Schema.optional(Schema.Any),
  truncated: Schema.optional(Schema.Boolean),
  omittedFiles: Schema.optional(Schema.Number),
  jumpToPath: Schema.optional(Schema.NullOr(Schema.String)),
  hideToolbar: Schema.Boolean,
  className: Schema.optional(Schema.String),
  request: Schema.optional(Schema.Any),
  labels: Schema.Any,
  renderDiff: Schema.optional(Schema.Any),
  renderFileIcon: Schema.optional(Schema.Any),
  previews: Schema.optional(Schema.Any),
});
type ListProps = typeof ListProps.Type;

const ListModel = Schema.Struct({
  ownMode: DiffMode,
  expanded: Schema.Array(Schema.String),
  /** Paths near the viewport, for a virtual list. */
  near: Schema.Array(Schema.String),
  /** Last measured height of each card, for its placeholder. */
  heights: Schema.Record(Schema.String, Schema.Number),
  jump: Schema.NullOr(
    Schema.Struct({ path: Schema.String, at: Schema.Number }),
  ),
});
type ListModel = typeof ListModel.Type;

const ListMessage = UiSchema.TaggedEnum({
  ToggledFile: { path: Schema.String },
  ChangedMode: { mode: DiffMode },
  ClickedExpandAll: {},
  ClickedCollapseAll: {},
  ChangedProps: {
    files: Schema.Boolean,
    jump: Schema.Boolean,
    request: Schema.Boolean,
  },
  ObservedFile: {
    path: Schema.String,
    near: Schema.Boolean,
    height: Schema.NullOr(Schema.Number),
  },
});

export const ArtifactsDiffListEvents = UiSchema.TaggedEnum({
  ChangedMode: { mode: DiffMode },
  ChangedAnyExpanded: { anyExpanded: Schema.Boolean },
});

const filesKey = (files: readonly ArtifactsDiffFile[]) =>
  files.map((file) => file.path).join("\n");

const scrolledTo = (model: ListModel, path: string): ListModel => ({
  ...model,
  expanded: model.expanded.includes(path)
    ? model.expanded
    : [...model.expanded, path],
  jump: { path, at: (model.jump?.at ?? 0) + 1 },
});

const applyRequest = (
  model: ListModel,
  props: ListProps,
  request: ArtifactsDiffListRequest,
): ListModel =>
  request.action === "scrollToPath"
    ? scrolledTo(model, request.path)
    : {
        ...model,
        expanded:
          request.action === "expandAll"
            ? (props.files as ArtifactsDiffFile[]).map((file) => file.path)
            : [],
      };

/** Sets the model and reports a change of whether any file is open. */
const settleList = ($: any, model: ListModel) => {
  const step = $.set(model);
  const anyExpanded = model.expanded.length > 0;
  return anyExpanded !== $.model.expanded.length > 0
    ? step.emit(ArtifactsDiffListEvents.ChangedAnyExpanded({ anyExpanded }))
    : step;
};

/** The stateful diff list: open files, the uncontrolled mode, virtual cards and jumps. */
export const ArtifactsDiffListComponent = Html.component({
  name: "ArtifactsDiffList",
  props: ListProps,
  model: ListModel,
  message: ListMessage,
  events: ArtifactsDiffListEvents,
  restore: false,
}).make({
  init: ($) => {
    const files = $.props.files as ArtifactsDiffFile[];
    let model: ListModel = {
      ownMode: $.props.defaultMode,
      expanded: [...initiallyExpanded(files)],
      near: files.slice(0, VIRTUALIZE_FILES).map((file) => file.path),
      heights: {},
      jump: null,
    };
    if ($.props.jumpToPath) model = scrolledTo(model, $.props.jumpToPath);
    return $.set(model).emit(
      ArtifactsDiffListEvents.ChangedAnyExpanded({
        anyExpanded: model.expanded.length > 0,
      }),
    );
  },
  onPropsChange: (props, previous) => {
    const files =
      filesKey(props.files as ArtifactsDiffFile[]) !==
      filesKey(previous.files as ArtifactsDiffFile[]);
    const jump = props.jumpToPath !== previous.jumpToPath;
    const request =
      (props.request as ArtifactsDiffListRequest | undefined)?.id !==
      (previous.request as ArtifactsDiffListRequest | undefined)?.id;
    return files || jump || request
      ? ListMessage.ChangedProps({ files, jump, request })
      : undefined;
  },
  update: {
    ToggledFile: ($, { path }) =>
      settleList($, {
        ...$.model,
        expanded: $.model.expanded.includes(path)
          ? $.model.expanded.filter((open) => open !== path)
          : [...$.model.expanded, path],
      }),
    ChangedMode: ($, { mode }) =>
      $.evolve({ ownMode: mode }).emit(
        ArtifactsDiffListEvents.ChangedMode({ mode }),
      ),
    ClickedExpandAll: ($) =>
      settleList(
        $,
        applyRequest($.model, $.props, { id: 0, action: "expandAll" }),
      ),
    ClickedCollapseAll: ($) =>
      settleList(
        $,
        applyRequest($.model, $.props, { id: 0, action: "collapseAll" }),
      ),
    ChangedProps: ($, changed) => {
      let model = $.model;
      // Keyed by paths, so an inline `files` array keeps what the user opened.
      if (changed.files) {
        model = {
          ...model,
          expanded: [
            ...initiallyExpanded($.props.files as ArtifactsDiffFile[]),
          ],
        };
      }
      if (changed.jump && $.props.jumpToPath) {
        model = scrolledTo(model, $.props.jumpToPath);
      }
      const request = $.props.request as ArtifactsDiffListRequest | undefined;
      if (changed.request && request) {
        model = applyRequest(model, $.props, request);
      }
      return settleList($, model);
    },
    ObservedFile: ($, { path, near, height }) =>
      $.evolve({
        near: (paths) =>
          near
            ? paths.includes(path)
              ? paths
              : [...paths, path]
            : paths.filter((other) => other !== path),
        heights: (heights) =>
          height === null ? heights : { ...heights, [path]: height },
      }),
  },
  view: (h, model) => {
    const p = h.props;
    const files = p.files as ArtifactsDiffFile[];
    const labels = p.labels as ArtifactsLabels;
    const mode = p.mode ?? model.ownMode;
    const changeMode = (next: ArtifactsDiffMode) =>
      ListMessage.ChangedMode({ mode: next });
    const expanded = new Set(model.expanded);
    const near = new Set(model.near);
    const virtual = files.length > VIRTUALIZE_FILES;
    const anyExpanded = expanded.size > 0;
    const options: ArtifactsDiffViewOptions = {
      labels,
      renderDiff: p.renderDiff,
      renderFileIcon: p.renderFileIcon,
      previews: p.previews,
    };
    const { jump } = model;

    const cards = files.map((file, index) => {
      const open = expanded.has(file.path);
      const mounted =
        !virtual || near.has(file.path) || jump?.path === file.path;
      const wrapper = h.div
        .key(file.path)
        .attr("data-diff-path", file.path)
        .class("shrink-0")
        .style(
          mounted
            ? {}
            : {
                height: `${model.heights[file.path] ?? estimateHeight(file, open)}px`,
                contain: "strict",
              },
        )
        .onMount(
          ObserveDiffFile({
            virtual,
            jump: jump?.path === file.path ? jump.at : 0,
          }).pipe(
            Mount.map(({ near, height }) =>
              ListMessage.ObservedFile({ path: file.path, near, height }),
            ),
          ),
        );
      return wrapper.children(
        mounted
          ? DiffFileCard(h, {
              file,
              expanded: open,
              isLast: index === files.length - 1,
              onToggle: ListMessage.ToggledFile({ path: file.path }),
              mode,
              onModeChange: changeMode,
              options,
            })
          : null,
      );
    });

    return h.div
      .attr("data-artifacts-part", "diff-list")
      .class(cn("flex min-w-0 flex-col gap-0", p.className))
      .children(
        !p.hideToolbar
          ? ArtifactsDiffToolbar(h, {
              files,
              stats: p.stats as ArtifactsDiffStats | undefined,
              truncated: p.truncated,
              omittedFiles: p.omittedFiles,
              mode,
              onModeChange: changeMode,
              anyExpanded,
              onExpandAll: ListMessage.ClickedExpandAll(),
              onCollapseAll: ListMessage.ClickedCollapseAll(),
              labels,
            })
          : null,
        p.truncated
          ? h.p
              .class(
                "m-0 border-b border-kumo-hairline px-4 py-2 text-xs text-kumo-subtle",
              )
              .children(labels.diffTruncated(files.length, p.omittedFiles))
          : null,
        ...cards,
      );
  },
});

export interface ArtifactsDiffListProps<M> extends ArtifactsDiffViewOptions {
  files: readonly ArtifactsDiffFile[];
  /** Controlled layout. */
  mode?: ArtifactsDiffMode | undefined;
  /** Uncontrolled starting layout. Default `"split"`. */
  defaultMode?: ArtifactsDiffMode | undefined;
  /** Returns the caller's message. */
  onModeChange?: ((mode: ArtifactsDiffMode) => M | undefined) | undefined;
  /** Totals from the loader; summed from `files` when left out. */
  stats?: ArtifactsDiffStats | undefined;
  /** Limits left out some files. */
  truncated?: boolean | undefined;
  omittedFiles?: number | undefined;
  /** Opens this file and scrolls to it whenever it changes. */
  jumpToPath?: string | null | undefined;
  /** React's imperative handle: opens a file and scrolls to it, or expands or collapses all files, once per `id`. */
  request?: ArtifactsDiffListRequest | undefined;
  /** Hide the built-in toolbar when an enclosing view renders a consolidated toolbar. */
  hideToolbar?: boolean | undefined;
  /** Notifies an enclosing consolidated toolbar when expanded state changes. Returns the caller's message. */
  onAnyExpandedChange?: ((anyExpanded: boolean) => M | undefined) | undefined;
  className?: string | undefined;
  /** Tells several lists under one parent apart. */
  key?: string | undefined;
}

const listProps = (props: ArtifactsDiffListProps<unknown>) =>
  defined({
    files: props.files,
    mode: props.mode,
    defaultMode: props.defaultMode ?? "split",
    stats: props.stats,
    truncated: props.truncated,
    omittedFiles: props.omittedFiles,
    jumpToPath: props.jumpToPath,
    hideToolbar: props.hideToolbar ?? false,
    className: props.className,
    request: props.request,
    labels: props.labels ?? ARTIFACTS_DEFAULT_LABELS,
    renderDiff: props.renderDiff,
    renderFileIcon: props.renderFileIcon,
    previews: props.previews,
  }) as never;

/**
 * Every changed file of a commit or compare, with totals, Collapse all /
 * Expand all and the Unified/Split switch. Small lists open their first
 * small files; long lists start collapsed and mount only files near the
 * viewport.
 */
export const ArtifactsDiffList = <M>(
  h: Html.H<M>,
  props: ArtifactsDiffListProps<M>,
) =>
  ArtifactsDiffListComponent(h, {
    ...(props.key !== undefined ? { key: props.key } : {}),
    props: listProps(props as ArtifactsDiffListProps<unknown>),
    onEmit: {
      ChangedMode: ({ mode }) => props.onModeChange?.(mode),
      ChangedAnyExpanded: ({ anyExpanded }) =>
        props.onAnyExpandedChange?.(anyExpanded),
    },
  });

const BrowserProps = Schema.Struct({
  list: Schema.Any,
  className: Schema.optional(Schema.String),
});

const BrowserMessage = UiSchema.TaggedEnum({
  SelectedPath: { path: Schema.String },
  ChangedProps: { files: Schema.Boolean, request: Schema.Boolean },
  ChangedMode: { mode: DiffMode },
  ChangedAnyExpanded: { anyExpanded: Schema.Boolean },
});

const browserList = (props: { readonly list: unknown }) =>
  props.list as ArtifactsDiffListProps<unknown>;

// One array per `files`, so the tree indexes the paths once.
const pathsOf = new WeakMap<readonly ArtifactsDiffFile[], string[]>();
const filePaths = (files: readonly ArtifactsDiffFile[]) => {
  let paths = pathsOf.get(files);
  if (!paths) {
    paths = files.map((file) => file.path);
    pathsOf.set(files, paths);
  }
  return paths;
};

/** The stateful diff browser: the file picked in the tree, sent to the list as requests. */
export const ArtifactsDiffBrowserComponent = Html.component({
  name: "ArtifactsDiffBrowser",
  props: BrowserProps,
  model: Schema.Struct({
    selectedPath: Schema.NullOr(Schema.String),
    /** The list's request: the caller's, or a pick in the tree. */
    request: Schema.NullOr(Schema.Any),
    seq: Schema.Number,
  }),
  message: BrowserMessage,
  events: ArtifactsDiffListEvents,
  restore: false,
}).make({
  init: () => ({ selectedPath: null, request: null, seq: 0 }),
  onPropsChange: (props, previous) => {
    const files =
      filesKey(browserList(props).files) !==
      filesKey(browserList(previous).files);
    const request =
      browserList(props).request?.id !== browserList(previous).request?.id;
    return files || request
      ? BrowserMessage.ChangedProps({ files, request })
      : undefined;
  },
  update: {
    SelectedPath: ($, { path }) => {
      const seq = $.model.seq + 1;
      return $.evolve({
        selectedPath: path,
        seq,
        request: { id: seq, action: "scrollToPath", path },
      });
    },
    ChangedProps: ($, { files, request }) => {
      const forwarded = browserList($.props).request;
      const seq = $.model.seq + 1;
      return $.evolve({
        selectedPath: (selected) => (files ? null : selected),
        ...(request && forwarded
          ? { seq, request: { ...forwarded, id: seq } }
          : {}),
      });
    },
    ChangedMode: ($, { mode }) =>
      $.emit(ArtifactsDiffListEvents.ChangedMode({ mode })),
    ChangedAnyExpanded: ($, { anyExpanded }) =>
      $.emit(ArtifactsDiffListEvents.ChangedAnyExpanded({ anyExpanded })),
  },
  view: (h, model) => {
    const list = browserList(h.props);
    const labels = list.labels ?? ARTIFACTS_DEFAULT_LABELS;
    const nav = list.files.length > 1;
    const paths = filePaths(list.files);
    const filesByPath = new Map(list.files.map((file) => [file.path, file]));
    return h.div
      .attr("data-artifacts-part", "diff-browser")
      .class(
        cn(
          "flex min-h-0 min-w-0 flex-1 flex-col",
          nav &&
            "@min-[1024px]/artifacts:grid @min-[1024px]/artifacts:grid-cols-[18rem_minmax(0,1fr)] @min-[1024px]/artifacts:grid-rows-[minmax(0,1fr)]",
          h.props.className,
        ),
      )
      .children(
        nav
          ? h.nav
              .attr("aria-label", labels.changedFiles)
              .class(
                "hidden min-h-0 self-stretch border-r border-kumo-hairline bg-kumo-base @min-[1024px]/artifacts:block",
              )
              .children(
                h.div
                  .class(
                    "sticky top-0 flex h-full max-h-[calc(100dvh-4rem)] min-h-0 flex-col",
                  )
                  .children(
                    FileTree(h, {
                      key: paths.join("\n"),
                      "aria-label": labels.changedFiles,
                      className: "min-h-0 flex-1",
                      paths,
                      selectedPath: model.selectedPath,
                      defaultExpandAll: true,
                      compactFolders: true,
                      stickyFolders: true,
                      onSelect: (path) => BrowserMessage.SelectedPath({ path }),
                      renderIcon: (h, { directory, path }) =>
                        directory
                          ? undefined
                          : ArtifactsFileIcon(h, {
                              path,
                              className: "size-4",
                              renderFileIcon: list.renderFileIcon,
                              previews: list.previews,
                            }),
                      renderLabel: (h, { directory, label, path }) =>
                        directory
                          ? undefined
                          : ArtifactsFileLabel(h, { name: label, key: path }),
                      renderTrailing: (h, { directory, path }) => {
                        if (directory) return null;
                        const file = filesByPath.get(path);
                        if (!file) return null;
                        return DiffStatsText(
                          h,
                          labels,
                          file.additions,
                          file.deletions,
                        );
                      },
                    }),
                  ),
              )
          : null,
        ArtifactsDiffList(h, {
          ...list,
          key: "diffs",
          request:
            (model.request as ArtifactsDiffListRequest | null) ?? undefined,
          className: "min-h-0 flex-1 overflow-y-auto overscroll-contain",
          onModeChange: (mode) => BrowserMessage.ChangedMode({ mode }),
          onAnyExpandedChange: (anyExpanded) =>
            BrowserMessage.ChangedAnyExpanded({ anyExpanded }),
        }),
      );
  },
});

export type ArtifactsDiffBrowserProps<M> = ArtifactsDiffListProps<M>;

/**
 * `ArtifactsDiffList` with the changed files tree beside it on wide
 * screens: choosing one opens it and scrolls to it. The commit and compare
 * views use it.
 */
export const ArtifactsDiffBrowser = <M>(
  h: Html.H<M>,
  { className, key, ...list }: ArtifactsDiffBrowserProps<M>,
) =>
  ArtifactsDiffBrowserComponent(h, {
    ...(key !== undefined ? { key } : {}),
    props: defined({ list, className }) as never,
    onEmit: {
      ChangedMode: ({ mode }) => list.onModeChange?.(mode),
      ChangedAnyExpanded: ({ anyExpanded }) =>
        list.onAnyExpandedChange?.(anyExpanded),
    },
  });
