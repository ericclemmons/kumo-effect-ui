import { Button, DropdownMenu } from "@kumo-effect/kumo";
import { DesktopIcon } from "@kumo-effect/kumo/icons/Desktop";
import { MoonIcon } from "@kumo-effect/kumo/icons/Moon";
import { SunIcon } from "@kumo-effect/kumo/icons/Sun";
import { Icon } from "@kumo-effect/kumo";
import { Effect, Queue, Schema, Stream } from "effect";
import { Command, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { untitled } from "../lib/untitled.ts";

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
const followTheme = Stream.callback<ThemePreference>((queue) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const stored = localStorage.getItem("theme");
      Queue.offerUnsafe(queue, isThemePreference(stored) ? stored : "system");
      const onChange = (event: Event) => {
        const theme = (event as CustomEvent<{ theme?: string }>).detail?.theme;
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
);

const themeOptions = [
  { value: "light", label: "Light", icon: themeIcons.light },
  { value: "dark", label: "Dark", icon: themeIcons.dark },
  { value: "system", label: "System", icon: themeIcons.system },
] as const;

/** `selectTheme` in ThemeToggle.tsx: store, apply and announce the theme. */
const SelectTheme = Command.make(
  "docs/SelectTheme",
  { args: { theme: ThemePreference } },
  ({ theme }) =>
    Effect.sync(() => {
      const resolvedTheme =
        theme === "system"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : theme;
      localStorage.setItem("theme", theme);
      document.documentElement.setAttribute("data-mode", resolvedTheme);
      window.dispatchEvent(
        new CustomEvent("kumo:theme-change", {
          detail: { theme, resolvedTheme },
        }),
      );
    }),
);

export const ThemeToggleMessage = UiSchema.TaggedEnum({
  ChangedTheme: { theme: ThemePreference },
  PickedTheme: { theme: Schema.String },
});

/**
 * Port of `ThemeToggle.tsx`. Server-renders the "Select theme" placeholder
 * React shows before mount, then the menu trigger for the current theme.
 */
export const ThemeToggle = Html.component({
  name: "ThemeToggle",
  model: Schema.Struct({ theme: ThemePreference, mounted: Schema.Boolean }),
  message: ThemeToggleMessage,
}).make({
  init: () => ({ theme: "system" as const, mounted: false }),
  update: {
    ChangedTheme: ($, { theme }) => $.evolve({ theme, mounted: true }),
    // The `kumo:theme-change` event it sends updates `theme`.
    PickedTheme: ($, { theme }) =>
      isThemePreference(theme)
        ? $.run(SelectTheme.make({ theme }).pipe(Command.asNoop))
        : $,
  },
  // Starts only in the browser, so the server renders the placeholder.
  subscriptions: () => [
    Subscription.make(
      "FollowTheme",
      followTheme.pipe(
        Stream.map((theme) => ThemeToggleMessage.ChangedTheme({ theme })),
      ),
    ),
  ],
  view: (h, { theme, mounted }) => {
    if (!mounted) {
      return Button(h, {
        variant: "ghost",
        shape: "square",
        "aria-label": "Select theme",
        children: Icon(h, DesktopIcon, { size: 20 }),
      });
    }
    return DropdownMenu.Root(h, {
      children: (menu) => [
        DropdownMenu.Trigger(h, menu, {
          render: untitled(
            Button(h, {
              variant: "ghost",
              shape: "square",
              "aria-label": `Select theme, current theme is ${theme}`,
              children: Icon(h, themeIcons[theme], { size: 20 }),
            }),
          ),
        }),
        DropdownMenu.Content(h, menu, {
          children: [
            DropdownMenu.RadioGroup(h, menu, {
              value: theme,
              onValueChange: (theme) =>
                ThemeToggleMessage.PickedTheme({ theme }),
              children: () => [
                DropdownMenu.Label(h, menu, { children: "Theme" }),
                ...themeOptions.map((option) =>
                  DropdownMenu.RadioItem(h, menu, {
                    value: option.value,
                    icon: option.icon,
                    children: () => [
                      option.label,
                      DropdownMenu.RadioItemIndicator(h, menu),
                    ],
                  }),
                ),
              ],
            }),
          ],
        }),
      ],
    });
  },
});
