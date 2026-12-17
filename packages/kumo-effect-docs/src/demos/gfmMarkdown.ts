// What kumo-docs-astro's `<ReactMarkdown remarkPlugins={[remarkGfm]}>` renders:
// the same unified pipeline (remark-parse, remark-gfm, remark-rehype), then
// the hast tree as Effect UI elements, as hast-util-to-jsx-runtime draws it.
import { find, html } from "property-information";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import type { Html } from "effect/ui/html";

// The hast nodes this file reads.
interface Element {
  readonly type: "element";
  readonly tagName: string;
  readonly properties: Record<
    string,
    | string
    | number
    | boolean
    | ReadonlyArray<string | number>
    | null
    | undefined
  >;
  readonly children: ReadonlyArray<Nodes>;
}
type Nodes =
  | { readonly type: "root"; readonly children: ReadonlyArray<Nodes> }
  | { readonly type: "text" | "raw"; readonly value: string }
  | { readonly type: "comment" | "doctype" }
  | Element;

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true });

/** hast-util-to-jsx-runtime drops whitespace between these elements' children. */
const tableElements = new Set(["table", "tbody", "thead", "tfoot", "tr"]);

const safeProtocol = /^(https?|ircs?|mailto|xmpp)$/i;

/** react-markdown's `defaultUrlTransform`: drops unsafe protocols. */
const urlTransform = (value: string) => {
  const colon = value.indexOf(":");
  const question = value.indexOf("?");
  const hash = value.indexOf("#");
  const slash = value.indexOf("/");
  return colon === -1 ||
    (slash !== -1 && colon > slash) ||
    (question !== -1 && colon > question) ||
    (hash !== -1 && colon > hash) ||
    safeProtocol.test(value.slice(0, colon))
    ? value
    : "";
};

/** Per-element overrides, React's `components` prop. */
export interface GfmComponents {
  readonly li?: (className: string | undefined, children: Array<any>) => any;
  readonly a?: (href: string, children: Array<any>) => any;
  readonly img?: (alt: string) => any;
}

const attributes = (element: Element) => {
  const attrs: Record<string, string> = {};
  let textAlign: string | undefined;
  for (const [key, value] of Object.entries(element.properties)) {
    if (value === undefined || value === null || value === false) continue;
    if (
      key === "align" &&
      (element.tagName === "td" || element.tagName === "th")
    ) {
      textAlign = String(value);
      continue;
    }
    const info = find(html, key);
    attrs[info.attribute] =
      value === true
        ? ""
        : Array.isArray(value)
          ? value.join(info.commaSeparated ? ", " : " ")
          : String(value);
  }
  return { attrs, textAlign };
};

/** Renders GitHub-flavored Markdown as react-markdown with remark-gfm does. */
export const gfmMarkdown = <M>(
  h: Html.H<M>,
  text: string,
  components: GfmComponents = {},
): Array<any> => {
  const tree = processor.runSync(processor.parse(text)) as unknown as Nodes;
  const draw = (node: Nodes, parent?: Element): Array<any> => {
    switch (node.type) {
      case "root":
        return node.children.flatMap((child) => draw(child));
      case "text":
      case "raw":
        return parent &&
          tableElements.has(parent.tagName) &&
          node.value.trim() === ""
          ? []
          : [node.value];
      case "element": {
        const children = node.children.flatMap((child) => draw(child, node));
        const props = node.properties;
        if (node.tagName === "li" && components.li) {
          const className = Array.isArray(props.className)
            ? props.className.join(" ")
            : undefined;
          return [components.li(className, children)];
        }
        if (node.tagName === "a" && components.a)
          return [
            components.a(urlTransform(String(props.href ?? "")), children),
          ];
        if (node.tagName === "img" && components.img)
          return [components.img(String(props.alt ?? ""))];
        const { attrs, textAlign } = attributes(node);
        if (node.tagName === "a" && attrs.href !== undefined)
          attrs.href = urlTransform(attrs.href);
        let element = (h as any)[node.tagName].attrs(attrs);
        if (textAlign) element = element.style({ textAlign });
        return [children.length ? element.children(...children) : element];
      }
      default:
        return [];
    }
  };
  return draw(tree);
};
