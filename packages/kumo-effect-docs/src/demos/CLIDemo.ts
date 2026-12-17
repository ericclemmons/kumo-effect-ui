// Port of kumo-docs-astro/src/components/demos/CLIDemo.tsx.
import { cn } from "@kumo-effect/kumo";
import { Effect, Schema, Stream } from "effect";
import { Component, Mount, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import registryJson from "virtual:kumo-registry";

interface PropInfo {
  readonly type: string;
  readonly optional?: boolean;
  readonly required?: boolean;
  readonly values?: ReadonlyArray<string>;
  readonly descriptions?: Readonly<Record<string, string>>;
  readonly default?: string;
}

interface ComponentInfo {
  readonly name: string;
  readonly description: string;
  readonly importPath: string;
  readonly category: string;
  readonly props: Readonly<Record<string, PropInfo>>;
  readonly examples?: ReadonlyArray<string>;
  readonly colors?: ReadonlyArray<string>;
  readonly subComponents?: Readonly<
    Record<string, { readonly description?: string }>
  >;
}

interface BlockInfo {
  readonly name: string;
  readonly description: string;
  readonly importPath: string;
  readonly category: string;
  readonly files: ReadonlyArray<string>;
  readonly dependencies?: ReadonlyArray<string>;
}

const registry = registryJson as {
  readonly version: string;
  readonly components: Readonly<Record<string, ComponentInfo>>;
  readonly blocks?: Readonly<Record<string, BlockInfo>>;
};

const HELP_TEXT = `Kumo CLI - Component registry and blocks distribution

BLOCKS:
  kumo init            Choose a custom blocks directory (optional)
  kumo blocks          List all available blocks for CLI installation
  kumo add <block>     Install a block (default directory: src/components/kumo)

COMPONENT REGISTRY:
  kumo ls              List all Kumo components with categories
  kumo doc <name>      Get detailed documentation for a component
  kumo docs            Get documentation for all components

GENERAL:
  kumo help            Show this help message
  clear                Clear terminal

Examples:
  kumo blocks
  kumo add PageHeader
  kumo ls
  kumo doc Button
  kumo docs`;

const formatProp = (name: string, prop: PropInfo): string[] => {
  const typeStr =
    prop.values && prop.values.length > 0
      ? prop.values.map((v) => `"${v}"`).join(" | ")
      : prop.type;
  const required = prop.required === true || prop.optional === false;
  const requiredStr = required ? "(required)" : "";
  const defaultStr = prop.default ? `[default: ${prop.default}]` : "";
  const lines = [`  ${name}: ${typeStr} ${requiredStr} ${defaultStr}`.trim()];
  for (const [value, desc] of Object.entries(prop.descriptions ?? {})) {
    lines.push(`    - "${value}": ${desc}`);
  }
  return lines;
};

const formatComponentDoc = (component: ComponentInfo): string[] => {
  const lines: string[] = [
    `# ${component.name}`,
    "",
    component.description,
    "",
    `Import: import { ${component.name} } from "${component.importPath}";`,
    "",
    `Category: ${component.category}`,
    "",
  ];
  const importantProps = ["variant", "size", "shape"];
  const propsToShow = Object.entries(component.props).filter(
    ([name, prop]) =>
      importantProps.includes(name) || prop.values || prop.required,
  );
  if (propsToShow.length > 0) {
    lines.push("## Props", "");
    for (const [propName, propInfo] of propsToShow.slice(0, 8)) {
      lines.push(...formatProp(propName, propInfo), "");
    }
    if (propsToShow.length > 8) {
      lines.push(`  ... and ${propsToShow.length - 8} more props`, "");
    }
  }
  if (component.subComponents) {
    lines.push("## Sub-Components", "");
    for (const [subName, subInfo] of Object.entries(component.subComponents)) {
      lines.push(`  ${component.name}.${subName}`);
      if (subInfo.description) lines.push(`    ${subInfo.description}`);
    }
    lines.push("");
  }
  const examples = component.examples ?? [];
  if (examples.length > 0) {
    lines.push("## Examples", "");
    for (const example of examples.slice(0, 2)) lines.push("  " + example);
    if (examples.length > 2) {
      lines.push("", `  (${examples.length - 2} more examples available)`);
    }
    lines.push("");
  }
  if (component.colors && component.colors.length > 0) {
    lines.push("## Semantic Tokens", "", "  " + component.colors.join(", "));
  }
  return lines;
};

const byCategory = <T extends { readonly category: string }>(
  items: ReadonlyArray<T>,
) => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const category = item.category || "Other";
    groups.set(category, [...(groups.get(category) ?? []), item]);
  }
  return [...groups.keys()].sort().map((category) => ({
    category,
    items: [...groups.get(category)!],
  }));
};

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name);

const truncate = (text: string, max: number) =>
  text.length > max ? text.slice(0, max - 3) + "..." : text;

const executeCommand = (
  input: string,
): { output: string[]; isError: boolean } => {
  const trimmed = input.trim();
  const parts = trimmed.split(/\s+/);
  const baseCommand = parts[0]?.toLowerCase();

  if (baseCommand === "clear") return { output: ["__CLEAR__"], isError: false };

  if (baseCommand !== "kumo" && baseCommand !== "npx") {
    if (!trimmed) return { output: [], isError: false };
    return {
      output: [`command not found: ${baseCommand}`, 'Try "kumo help"'],
      isError: true,
    };
  }

  let commandIndex = 1;
  if (baseCommand === "npx") {
    if (parts[1] === "@cloudflare/kumo") {
      commandIndex = 2;
    } else {
      return { output: [`Unknown package: ${parts[1]}`], isError: true };
    }
  }

  const command = parts[commandIndex]?.toLowerCase();
  const arg = parts[commandIndex + 1];
  const componentCount = Object.keys(registry.components).length;

  switch (command) {
    case "ls": {
      const components = Object.values(registry.components);
      const output = [`Kumo Components (${components.length} total)`, ""];
      for (const { category, items } of byCategory(components)) {
        output.push(`${category}:`);
        for (const component of items.sort(byName)) {
          output.push(
            `  ${component.name} - ${truncate(component.description, 50)}`,
          );
        }
        output.push("");
      }
      return { output, isError: false };
    }

    case "doc":
    case "docs": {
      if (!arg && command === "doc") {
        const output = [
          `# Kumo Component Documentation`,
          "",
          `${componentCount} components available`,
          "",
          'Use "kumo doc <ComponentName>" for detailed docs',
          "",
          "Components:",
        ];
        for (const name of Object.keys(registry.components).sort()) {
          output.push(`  - ${name}`);
        }
        return { output, isError: false };
      }

      if (arg) {
        const lowerArg = arg.toLowerCase();
        const component = Object.values(registry.components).find(
          (c) => c.name.toLowerCase() === lowerArg,
        );
        if (!component) {
          const similar = Object.keys(registry.components)
            .filter(
              (n) =>
                n.toLowerCase().includes(lowerArg) ||
                lowerArg.includes(n.toLowerCase()),
            )
            .slice(0, 5);
          const output = [`Component "${arg}" not found.`];
          if (similar.length > 0) {
            output.push("", `Did you mean: ${similar.join(", ")}?`);
          }
          output.push("", 'Run "kumo ls" to see all available components.');
          return { output, isError: true };
        }
        return { output: formatComponentDoc(component), isError: false };
      }

      const output = [
        `# Kumo Component Documentation`,
        "",
        `${componentCount} components available`,
        "",
        "---",
      ];
      for (const component of Object.values(registry.components).slice(0, 3)) {
        output.push("", ...formatComponentDoc(component), "", "---");
      }
      output.push(
        "",
        `... and ${componentCount - 3} more components`,
        "",
        'Use "kumo doc <name>" to see a specific component.',
      );
      return { output, isError: false };
    }

    case "init":
      return {
        output: [
          "Initializing Kumo configuration...",
          "",
          "Where should blocks be installed? (src/components/kumo): src/components/kumo",
          "",
          "Created kumo.json with the following configuration:",
          "   Blocks directory: src/components/kumo",
          "",
          "Next steps:",
          '  1. Run "kumo blocks" to see available blocks',
          '  2. Run "kumo add <block-name>" to install a block',
        ],
        isError: false,
      };

    case "blocks": {
      if (!registry.blocks) {
        return {
          output: ["No blocks available in this version."],
          isError: true,
        };
      }
      const blocks = Object.values(registry.blocks);
      const output = [`Kumo Blocks (${blocks.length} total)`, ""];
      for (const { category, items } of byCategory(blocks)) {
        output.push(`${category}:`);
        for (const block of items.sort(byName)) {
          output.push(`  ${block.name} - ${truncate(block.description, 60)}`);
        }
        output.push("");
      }
      output.push(
        "To install a block, run:",
        "  kumo add <block-name>",
        "",
        "Example:",
        "  kumo add PageHeader",
      );
      return { output, isError: false };
    }

    case "add": {
      if (!arg) {
        return {
          output: [
            "Error: Block name is required.",
            "",
            "Usage: kumo add <block-name>",
            'Run "kumo blocks" to see available blocks.',
          ],
          isError: true,
        };
      }
      const block = registry.blocks?.[arg];
      if (!block) {
        const lowerArg = arg.toLowerCase();
        const matched = Object.values(registry.blocks ?? {}).find(
          (b) => b.name.toLowerCase() === lowerArg,
        );
        if (matched) return executeCommand(`kumo add ${matched.name}`);
        return {
          output: [
            `Error: Block '${arg}' not found.`,
            'Run "kumo blocks" to see available blocks.',
          ],
          isError: true,
        };
      }
      const output = [`Installing block: ${block.name}`];
      for (const file of block.files) output.push(`  ${file}`);
      output.push("");
      if (block.dependencies && block.dependencies.length > 0) {
        output.push("This block depends on the following Kumo components:");
        for (const dep of block.dependencies) {
          output.push(`  - ${dep} (from @cloudflare/kumo)`);
        }
        output.push(
          "",
          "Make sure @cloudflare/kumo is installed in your project:",
          "  pnpm add @cloudflare/kumo",
          "",
        );
      }
      output.push(
        `Successfully installed ${block.name}!`,
        "",
        "From src/App.tsx use",
        `  import { ${block.name} } from "./components/kumo/${block.importPath}";`,
      );
      return { output, isError: false };
    }

    case "help":
    case "--help":
    case "-h":
    case undefined:
      return { output: HELP_TEXT.split("\n"), isError: false };

    default:
      return {
        output: [`Unknown command: ${command}`, "", HELP_TEXT],
        isError: true,
      };
  }
};

const LineType = Schema.Literals(["input", "output", "error"]);
const TerminalLine = Schema.Struct({ type: LineType, content: Schema.String });
type TerminalLine = typeof TerminalLine.Type;

const Message = UiSchema.TaggedEnum({
  ChangedInput: { value: Schema.String },
  Submitted: {},
  PressedHistory: { direction: Schema.Literals(["up", "down"]) },
  Cleared: {},
  PickedCommand: { command: Schema.String },
});

const InputRef = Html.ref("KumoCLITerminal.input", "input");
const silent = () => Component.noop;

// React's `useEffect` scrolling the terminal to the bottom on new lines.
const ScrollToBottom = Mount.makeStream(
  "kumo-docs/CLITerminalScroll",
  { args: { lines: Schema.Number } },
  (el: HTMLElement, _initial, changes) =>
    Stream.callback<never>(() =>
      Effect.gen(function* () {
        el.scrollTop = el.scrollHeight;
        yield* Stream.runForEach(changes, () =>
          Effect.sync(() => {
            el.scrollTop = el.scrollHeight;
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

const examples = [
  "kumo help",
  "kumo blocks",
  "kumo add PageHeader",
  "kumo ls",
  "kumo doc Button",
];

const Terminal = Html.component({
  name: "CLITerminal",
  model: Schema.Struct({
    lines: Schema.Array(TerminalLine),
    currentInput: Schema.String,
    historyIndex: Schema.Number,
    commandHistory: Schema.Array(Schema.String),
  }),
  message: Message,
}).make({
  init: () => ({
    lines: [
      {
        type: "output" as const,
        content: `Kumo CLI v${registry.version} - Type "kumo help" for commands`,
      },
    ],
    currentInput: "",
    historyIndex: -1,
    commandHistory: [],
  }),
  update: {
    ChangedInput: ($, { value }) => $.evolve({ currentInput: value }),
    PickedCommand: ($, { command }) =>
      $.evolve({ currentInput: command }).run(
        HtmlCommand.focus(InputRef, silent, { preventScroll: true }),
      ),
    Cleared: ($) => $.evolve({ lines: [] }),
    Submitted: ($) => {
      const input = $.model.currentInput;
      if (!input) {
        return $.evolve({
          lines: (lines) => [...lines, { type: "input", content: "" }],
        });
      }
      const { output, isError } = executeCommand(input);
      const step = $.evolve({
        currentInput: "",
        historyIndex: -1,
        commandHistory: (history) =>
          input.trim() ? [...history, input] : history,
      });
      if (output[0] === "__CLEAR__") return step.evolve({ lines: [] });
      const added: ReadonlyArray<TerminalLine> = [
        { type: "input", content: input },
        ...output.map((content) => ({
          type: isError ? ("error" as const) : ("output" as const),
          content,
        })),
      ];
      return step.evolve({ lines: (lines) => [...lines, ...added] });
    },
    PressedHistory: ($, { direction }) => {
      const { commandHistory, historyIndex } = $.model;
      if (direction === "up") {
        if (commandHistory.length === 0) return $.model;
        const index =
          historyIndex === -1
            ? commandHistory.length - 1
            : Math.max(0, historyIndex - 1);
        return $.evolve({
          historyIndex: index,
          currentInput: commandHistory[index] ?? "",
        });
      }
      if (historyIndex === -1) return $.model;
      const index = historyIndex + 1;
      return index >= commandHistory.length
        ? $.evolve({ historyIndex: -1, currentInput: "" })
        : $.evolve({
            historyIndex: index,
            currentInput: commandHistory[index] ?? "",
          });
    },
  },
  view: (h, { lines, currentInput }) =>
    h.div.class("flex flex-col gap-4").children(
      h.div.class("text-sm text-kumo-default").children(
        h.div.class("flex flex-wrap gap-2").children(
          examples.map((cmd) =>
            h.button
              .key(cmd)
              .attr("type", "button")
              .on("click", Message.PickedCommand({ command: cmd }))
              .class(
                "rounded bg-kumo-overlay px-2 py-1 font-mono text-xs text-kumo-default transition-colors hover:bg-kumo-recessed",
              )
              .children(cmd),
          ),
        ),
      ),
      h.label
        .class(
          "relative block h-[500px] w-full max-w-[800px] cursor-text overflow-x-auto overflow-y-auto overscroll-contain rounded-lg bg-black p-4 font-mono text-sm text-white",
        )
        .onMount(ScrollToBottom({ lines: lines.length }))
        .children(
          lines.map((line, i) =>
            h.span
              .key(String(i))
              .class(
                cn(
                  "block whitespace-pre-wrap",
                  line.type !== "input" &&
                    lines[i - 1]?.type === "input" &&
                    "mt-1",
                ),
              )
              .children(
                line.type === "input"
                  ? h.span
                      .class("text-kumo-success")
                      .children(h.span.children("$"), " ", line.content)
                  : line.type === "error"
                    ? h.span.class("text-kumo-danger").children(line.content)
                    : h.span
                        .class("text-kumo-success opacity-90")
                        .children(line.content),
              ),
          ),
          h.span.class("flex items-center").children(
            h.span.class("text-kumo-success").children("$"),
            h.span.class("mx-1 text-kumo-success").children(currentInput),
            h.span.class("ml-0.5 inline-block h-4 w-2 animate-pulse bg-white"),
            h.input
              .ref(InputRef)
              .attr("type", "text")
              .value(currentInput)
              .on("input", ({ value }) => Message.ChangedInput({ value }))
              .on(
                "keydown",
                ({ key, ctrl }) =>
                  key === "Enter"
                    ? Message.Submitted()
                    : key === "ArrowUp"
                      ? Message.PressedHistory({ direction: "up" })
                      : key === "ArrowDown"
                        ? Message.PressedHistory({ direction: "down" })
                        : key === "l" && ctrl
                          ? Message.Cleared()
                          : undefined,
                { preventDefault: true },
              )
              .class("absolute opacity-0")
              .attr("aria-label", "Terminal input"),
          ),
        ),
      h.p
        .class("text-xs text-kumo-subtle")
        .children("Tip: Use arrow keys for command history, Ctrl+L to clear"),
    ),
});

export const CLITerminal = <M>(h: Html.H<M>) => Terminal(h, {});
