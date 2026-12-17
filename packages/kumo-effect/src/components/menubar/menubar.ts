/**
 * MenuBar: a row of icon buttons, each with a tooltip, and arrow-key focus
 * movement between them. Kumo draws it itself (no Base UI Menubar).
 */
import { Effect, Stream } from "effect";
import { Mount, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Icon, isIconData, type IconData } from "../../icons/icon.ts";
import { cn } from "../../utils/cn.ts";
import { tooltipTrigger } from "../tooltip/tooltip.ts";

export const KUMO_MENUBAR_VARIANTS = {} as const;

export const KUMO_MENUBAR_DEFAULT_VARIANTS = {} as const;

export interface KumoMenuBarVariantsProps {}

export function menuBarVariants(_props: KumoMenuBarVariantsProps = {}) {
  return cn(
    "flex rounded-lg border border-kumo-recessed bg-kumo-recessed pl-px shadow-xs transition-colors",
  );
}

export interface MenuOptionProps<M> {
  /** Icon data, a view function, or an icon element (sized to 18px like React's `IconContext`). */
  readonly icon: IconData | ((h: Html.H<M>) => unknown) | View.Input<M, any>;
  readonly id?: number | string | undefined;
  /** Message sent on click. */
  readonly onClick?: M | undefined;
  readonly tooltip: string;
}

export interface MenuBarProps<M> {
  readonly className?: string | undefined;
  readonly isActive: number | boolean | string | undefined;
  readonly options: ReadonlyArray<MenuOptionProps<M>>;
  /** When `true`, each option's `id` (not its index) is compared with `isActive`. */
  readonly optionIds?: boolean | undefined;
}

const sized = <M>(h: Html.H<M>, icon: MenuOptionProps<M>["icon"]) => {
  if (isIconData(icon)) return Icon(h, icon, { size: 18 });
  if (typeof icon === "function")
    return (icon as (h: Html.H<M>) => unknown)(h) as any;
  const node = icon as any;
  // An icon element from `Icon(h, …)`: React's IconContext sets its size.
  if (node && node.tag === "svg" && typeof node.attrs === "function")
    return node.attrs({ width: "18", height: "18" });
  return node;
};

/** Arrow keys move focus between the bar's focusable elements, as Kumo's `useMenuNavigation`. */
const MenuNavigation = Mount.makeStream(
  "KumoMenuNavigation",
  { args: {} },
  (node: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const controller = new AbortController();
          const document = node.ownerDocument;
          let active: HTMLElement | null = null;
          let keys: AbortController | null = null;
          const focusable = () =>
            Array.from(
              node.querySelectorAll<HTMLElement>(
                'a, button, input, textarea, select, details, [tabindex]:not([tabindex="-1"])',
              ),
            );
          const onKeyDown = (event: KeyboardEvent) => {
            if (!active) return;
            const elements = focusable();
            const index = elements.indexOf(active);
            let next = index;
            if (event.key === "ArrowRight") {
              event.preventDefault();
              next = (index + 1) % elements.length;
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              next = (index - 1 + elements.length) % elements.length;
            } else return;
            active = elements[next] ?? null;
            active?.focus();
          };
          node.addEventListener(
            "focusin",
            () => {
              active = document.activeElement as HTMLElement | null;
              keys?.abort();
              keys = new AbortController();
              document.addEventListener("keydown", onKeyDown, {
                signal: keys.signal,
              });
            },
            { signal: controller.signal },
          );
          node.addEventListener(
            "focusout",
            () => {
              active = null;
              keys?.abort();
              keys = null;
            },
            { signal: controller.signal },
          );
          return () => {
            controller.abort();
            keys?.abort();
          };
        }),
        (stop) => Effect.sync(stop),
      ),
    ),
);

/** A horizontal bar of icon buttons with tooltips. Mirrors `@cloudflare/kumo`'s `MenuBar`. */
export const MenuBar = <M>(h: Html.H<M>, props: MenuBarProps<M>) => {
  const { className, isActive, options, optionIds = false } = props;
  return h.nav
    .class(
      cn(
        "isolate flex rounded-lg bg-kumo-recessed pl-px shadow-xs ring ring-kumo-line transition-colors",
        className,
      ),
    )
    .onMount(MenuNavigation({}))
    .children(
      ...options.map((option, index) => {
        const id = optionIds ? option.id : index;
        let button = h.button
          .attrs({
            "data-kumo-component": "MenuBar",
            "data-kumo-part": "option",
            "aria-label": option.tooltip,
          })
          .class(
            cn(
              "relative -ml-px flex h-full w-11 cursor-pointer items-center justify-center rounded-md border-none bg-kumo-recessed transition-colors first:rounded-l-lg last:rounded-r-lg focus:z-3 focus:ring-kumo-focus/50 focus:outline-hidden focus-visible:z-3 focus-visible:ring-2 focus-visible:ring-kumo-brand",
              {
                "z-2 bg-kumo-base shadow-xs transition-colors": isActive === id,
              },
            ),
          );
        if (option.onClick !== undefined)
          button = button.on("click", () => option.onClick as M);
        return tooltipTrigger(
          h,
          button.children(sized(h, option.icon)) as any,
          option.tooltip,
          `option-${index}`,
        );
      }),
    );
};
