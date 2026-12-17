import type { Fixture } from "@kumo-effect/kumo/fixtures";

const readme = `# Artifacts demo

A **Git-compatible** repository, with _inline_ \`code\`, __bold__ and *italic* text.
This line continues the paragraph.

## Getting started

1. Install the dependencies
2. Run \`pnpm dev\`
3) Open the [docs](https://developers.cloudflare.com/) or [mail us](mailto:team@example.com)

- [x] Write the parser
- [ ] Ship the renderer
- Plain item that
  wraps onto a second line

* Star list
+ Plus list

### Code

\`\`\`ts
export default {
  fetch() {
    return new Response("Hello");
  },
};
\`\`\`

~~~
tilde fence
~~~

#### Table

| Name | Size | Notes |
| :--- | ---: | --- |
| \`index.ts\` | 1 KB | entry **point** |
| README.md | 2 KB |
| logo.png | 3 KB | binary |

> A quote with a [relative link](docs/guide.md).
>
> Second paragraph of the quote.

---

![Architecture diagram](docs/diagram.png) and ![](logo.svg) and [anchor](#getting-started).
[unsafe](javascript:alert(1)) and [outside](../../etc/passwd).

##### Small heading ###
###### Smallest heading
***
`;

const csv = `name,size,"notes, quoted"
index.ts,1024,"entry ""point"""
README.md,2048,
logo.png,3072,binary,extra
`;

const json = JSON.stringify(
  {
    name: "artifacts-demo",
    version: "1.0.0",
    private: true,
    count: 3,
    nothing: null,
    scripts: { dev: "vite", build: "vite build", nested: { deep: [1, 2] } },
    keywords: ["git", "artifacts"],
  },
  null,
  2,
);

const jsonc = `{
  // Comments and trailing commas parse in .jsonc
  "compilerOptions": {
    "strict": true, /* block */
    "paths": ["./src/*",],
  },
}`;

export const artifactsPreviewsFixtures: ReadonlyArray<Fixture> = [
  // Markdown
  {
    id: "artifacts-previews/markdown/readme",
    component: "ArtifactsMarkdownDemo",
    props: { source: readme, path: "README.md" },
    viewport: { width: 900, height: 1600 },
  },
  {
    id: "artifacts-previews/markdown/plain",
    component: "ArtifactsMarkdownDemo",
    props: {
      source: "README\n\n  Plain text keeps   its spacing.\n* not a list",
      path: "README.txt",
      plain: true,
    },
  },
  {
    id: "artifacts-previews/markdown/crlf",
    component: "ArtifactsMarkdownDemo",
    props: {
      source: "Title\r\n=====\r\n\r\nLine one\r\nline two\r\n",
      path: "docs/notes.md",
    },
  },
  // Built-in previews
  {
    id: "artifacts-previews/preview/markdown",
    component: "ArtifactsPreviewDemo",
    props: {
      preview: "markdown",
      path: "docs/guide.md",
      text: "## Guide\n\nSee the [readme](../README.md).",
    },
  },
  {
    id: "artifacts-previews/preview/csv",
    component: "ArtifactsPreviewDemo",
    props: { preview: "csv", path: "data/files.csv", text: csv },
  },
  {
    id: "artifacts-previews/preview/tsv",
    component: "ArtifactsPreviewDemo",
    props: {
      preview: "csv",
      path: "data/files.tsv",
      text: "a\tb\n1\t2\n3\t4\n",
    },
  },
  {
    id: "artifacts-previews/preview/json",
    component: "ArtifactsPreviewDemo",
    props: { preview: "json", path: "package.json", text: json },
    viewport: { width: 900, height: 700 },
  },
  {
    id: "artifacts-previews/preview/jsonc",
    component: "ArtifactsPreviewDemo",
    props: { preview: "json", path: "tsconfig.jsonc", text: jsonc },
  },
  {
    id: "artifacts-previews/preview/svg",
    component: "ArtifactsPreviewDemo",
    props: {
      preview: "svg",
      path: "logo.svg",
      text: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#f38020"/></svg>',
    },
  },
  {
    id: "artifacts-previews/preview/pdf-too-large",
    component: "ArtifactsPreviewDemo",
    props: {
      preview: "pdf",
      path: "docs/manual.pdf",
      url: "https://example.com/manual.pdf",
      size: 60 * 1024 * 1024,
      isBinary: true,
    },
  },
  // Preview slot: the size gate and the failure note
  {
    id: "artifacts-previews/slot/too-large",
    component: "ArtifactsPreviewSlotDemo",
    props: {
      preview: "json",
      path: "data/huge.json",
      text: "{}",
      size: 3 * 1024 * 1024,
    },
  },
  {
    id: "artifacts-previews/slot/failed",
    component: "ArtifactsPreviewSlotDemo",
    props: { preview: "broken", path: "notes.broken", text: "x" },
  },
  {
    id: "artifacts-previews/slot/failed-show-code",
    component: "ArtifactsPreviewSlotDemo",
    props: {
      preview: "broken",
      path: "notes.broken",
      text: "x",
      showCode: true,
    },
  },
  {
    id: "artifacts-previews/slot/invalid-json",
    component: "ArtifactsPreviewSlotDemo",
    props: {
      preview: "json",
      path: "bad.json",
      text: "{ nope",
      showCode: true,
    },
  },
];
