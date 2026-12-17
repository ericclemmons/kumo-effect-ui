// Fixture-only React components for the navigation group: compounds that
// take render functions, which JSON fixtures can't hold. kumo-effect's
// src/fixtures/navigation-demos.ts draws the same names. React and Kumo come
// in as arguments: this package doesn't depend on React.
type ReactLike = {
  createElement: (type: any, props?: any, ...children: any[]) => unknown;
};

export interface PaletteItem {
  readonly id: string;
  readonly title: string;
  readonly breadcrumbs?: ReadonlyArray<string>;
  readonly titleHighlights?: ReadonlyArray<readonly [number, number]>;
  readonly description?: string;
  readonly external?: boolean;
  readonly disabled?: boolean;
}

export interface PaletteGroup {
  readonly label: string;
  readonly items: ReadonlyArray<PaletteItem>;
}

export interface CommandPaletteDemoProps {
  /** Draw `ResultItem`s instead of `Item`s. */
  readonly result?: boolean;
  readonly groups?: ReadonlyArray<PaletteGroup>;
  /** A flat list of items, without groups. */
  readonly flat?: ReadonlyArray<PaletteItem>;
  readonly value?: string;
  /** Draw `Loading` in the list instead of the results. */
  readonly loading?: boolean;
  /** Wrap the panel in `CommandPalette.Root`, open. */
  readonly dialog?: boolean;
  readonly placeholder?: string;
}

export const makeNavigationDemos = (
  React: ReactLike,
  Kumo: Record<string, any>,
) => {
  const h = React.createElement;
  const CP = Kumo.CommandPalette;
  const item = (props: CommandPaletteDemoProps) => (entry: PaletteItem) =>
    props.result
      ? h(CP.ResultItem, {
          key: entry.id,
          value: entry,
          title: entry.title,
          breadcrumbs: entry.breadcrumbs,
          titleHighlights: entry.titleHighlights,
          description: entry.description,
          external: entry.external,
          onClick: () => {},
        })
      : h(
          CP.Item,
          {
            key: entry.id,
            value: entry,
            disabled: entry.disabled,
            onClick: () => {},
          },
          entry.title,
        );

  /** A command palette panel (or open Root) with groups or a flat list. */
  const CommandPaletteDemo = (props: CommandPaletteDemoProps) => {
    const items = props.flat ?? props.groups ?? [];
    const results = props.flat
      ? h(CP.Results, null, item(props))
      : h(CP.Results, null, (group: PaletteGroup) =>
          h(
            CP.Group,
            { key: group.label, items: group.items },
            h(CP.GroupLabel, null, group.label),
            h(CP.Items, null, item(props)),
          ),
        );
    const children = [
      h(CP.Input, {
        key: "input",
        placeholder: props.placeholder ?? "Search…",
      }),
      h(
        CP.List,
        { key: "list" },
        props.loading ? h(CP.Loading) : results,
        h(CP.Empty, null, "No results found"),
      ),
      h(
        CP.Footer,
        { key: "footer" },
        h("span", null, "↑↓ to navigate"),
        h("span", null, "↵ to select"),
      ),
    ];
    const shared = {
      items,
      value: props.value ?? "",
      onValueChange: () => {},
      itemToStringValue: (entry: PaletteGroup | PaletteItem) =>
        "label" in entry ? entry.label : entry.title,
    };
    return props.dialog
      ? h(
          CP.Root,
          { ...shared, open: true, onOpenChange: () => {} },
          ...children,
        )
      : h(CP.Panel, shared, ...children);
  };

  return { CommandPaletteDemo };
};
