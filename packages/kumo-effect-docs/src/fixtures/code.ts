import type { Fixture } from "@kumo-effect/kumo/fixtures";

export const codeFixtures: ReadonlyArray<Fixture> = [
  ...["ts", "tsx", "jsonc", "bash", "css"].map((lang) => ({
    id: `code/${lang}`,
    component: "Code",
    props: { lang, code: 'const greeting = "Hello!";\nconsole.log(greeting);' },
  })),
  {
    id: "code/block",
    component: "Code.Block",
    props: { lang: "tsx", code: "const x = <Button />;" },
  },
  {
    id: "code-block/default",
    component: "CodeBlock",
    props: { code: "npm install @cloudflare/kumo", lang: "bash" },
  },
];
