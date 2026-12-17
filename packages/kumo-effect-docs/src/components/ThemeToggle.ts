import { Button } from "@kumo-effect/kumo";
import { DesktopIcon } from "@kumo-effect/kumo/icons/Desktop";
import { MoonIcon } from "@kumo-effect/kumo/icons/Moon";
import { SunIcon } from "@kumo-effect/kumo/icons/Sun";
import { Icon } from "@kumo-effect/kumo";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

export const ThemePreference = Schema.Literals(["light", "dark", "system"]);
export type ThemePreference = typeof ThemePreference.Type;

const themeIcons = {
  light: SunIcon,
  dark: MoonIcon,
  system: DesktopIcon,
} as const;

const isThemePreference = (value: unknown): value is ThemePreference =>
  value === "light" || value === "dark" || value === "system";

/**
 * The stored theme, then every `kumo:theme-change` (sent by the "d" shortcut
 * in `index.html` and by the theme menu).
 */
const FollowTheme = Mount.makeStream("FollowTheme", {}, (_node: HTMLElement) =>
  Stream.callback<ThemePreference>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const stored = localStorage.getItem("theme");
        Queue.offerUnsafe(queue, isThemePreference(stored) ? stored : "system");
        const onChange = (event: Event) => {
          const theme = (event as CustomEvent<{ theme?: string }>).detail
            ?.theme;
          if (isThemePreference(theme)) Queue.offerUnsafe(queue, theme);
        };
        window.addEventListener("kumo:theme-change", onChange);
        return onChange;
      }),
      (onChange) =>
        Effect.sync(() =>
          window.removeEventListener("kumo:theme-change", onChange),
        ),
    ),
  ),
);

export const ThemeToggleMessage = UiSchema.TaggedEnum({
  ChangedTheme: { theme: ThemePreference },
});

/**
 * Port of `ThemeToggle.tsx`. Server-renders the "Select theme" placeholder
 * React shows before mount, then the menu trigger for the current theme.
 *
 * TODO(overlays): open the Light/Dark/System radio menu once DropdownMenu is
 * ported. Until then the trigger renders Base UI's closed `Menu.Trigger`
 * attributes and the "d" key switches themes.
 */
// Button returns a Tooltip only when given a `title`; these never are.
const untitled = <B>(button: B) => button as Extract<B, { onMount: unknown }>;

export const ThemeToggle = Html.component({
  name: "ThemeToggle",
  model: Schema.Struct({ theme: ThemePreference, mounted: Schema.Boolean }),
  message: ThemeToggleMessage,
}).make({
  init: () => ({ theme: "system" as const, mounted: false }),
  update: {
    ChangedTheme: ($, { theme }) => $.evolve({ theme, mounted: true }),
  },
  view: (h, { theme, mounted }) => {
    const follow = FollowTheme().pipe(
      Mount.map((theme) => ThemeToggleMessage.ChangedTheme({ theme })),
    );
    if (!mounted) {
      return untitled(
        Button(h, {
          variant: "ghost",
          shape: "square",
          "aria-label": "Select theme",
          children: Icon(h, DesktopIcon, { size: 20 }),
        }),
      ).onMount(follow);
    }
    return untitled(
      Button(h, {
        variant: "ghost",
        shape: "square",
        "aria-label": `Select theme, current theme is ${theme}`,
        tabIndex: 0,
        "aria-haspopup": "menu",
        "aria-expanded": "false",
        id: h.id("theme-menu-trigger"),
        children: Icon(h, themeIcons[theme], { size: 20 }),
      }),
    ).onMount(follow);
  },
});
