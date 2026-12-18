// Port of kumo-docs-astro/src/components/demos/SelectDemo.tsx.
// TODO(select): values are strings, so object-valued demos select an object's
// `value` (or `id`) and look the object up. Uncontrolled demos use
// `defaultValue`, which looks and behaves the same as React's state.
import { Badge, Select, textRuns } from "@kumo-effect/kumo";
import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

/** Basic Select with visible label - the recommended pattern. */
export const SelectBasicDemo = <M>(h: Html.H<M>, key = "select-basic") =>
  Select(h, {
    key,
    id: key.replaceAll("-", "_"),
    label: "Favorite Fruit",
    className: "w-[200px]",
    defaultValue: "apple",
    items: { apple: "Apple", banana: "Banana", cherry: "Cherry" },
  });

/** Select trigger sizes (xs/sm/base/lg) matching Input and Combobox. */
export const SelectSizesDemo = <M>(h: Html.H<M>) =>
  h.div.class("grid gap-4").children(
    ...(["xs", "sm", "base", "lg"] as const).map((size) =>
      h.div.class("flex items-center gap-3").children(
        h.span.class("w-10 text-sm text-kumo-subtle").children(size),
        Select(h, {
          key: `select-size-${size}`,
          "aria-label": `Select size ${size}`,
          size,
          className: "w-[200px]",
          placeholder: "Choose...",
          items: { a: "Option A", b: "Option B" },
        }),
      ),
    ),
  );

/** Select without visible label - use aria-label for accessibility. */
export const SelectWithoutLabelDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-without-label",
    "aria-label": "Select a fruit",
    className: "w-[200px]",
    defaultValue: "apple",
    items: { apple: "Apple", banana: "Banana", cherry: "Cherry" },
  });

/** Select with label and description text. */
export const SelectWithDescriptionDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-with-description",
    label: "Issue Type",
    description: "Choose the category that best describes your issue",
    className: "w-[280px]",
    defaultValue: null,
    items: {
      bug: "Bug",
      documentation: "Documentation",
      feature: "Feature",
    },
  });

/** Select with label and validation error. */
export const SelectWithErrorDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-with-error",
    label: "Issue Type",
    error: "Please select an issue type",
    className: "w-[280px]",
    value: null,
    items: {
      bug: "Bug",
      documentation: "Documentation",
      feature: "Feature",
    },
  });

/** Select with placeholder text when no value is selected. */
export const SelectPlaceholderDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-placeholder",
    label: "Category",
    placeholder: "Choose a category...",
    className: "w-[200px]",
    defaultValue: null,
    items: {
      bug: "Bug",
      documentation: "Documentation",
      feature: "Feature",
    },
  });

/** Select with label tooltip for additional context. */
export const SelectWithTooltipDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-with-tooltip",
    label: "Priority",
    labelTooltip: "Higher priority issues are addressed first",
    placeholder: "Select priority",
    className: "w-[200px]",
    defaultValue: null,
    items: {
      low: "Low",
      medium: "Medium",
      high: "High",
      critical: "Critical",
    },
  });

const languages = [
  { value: "en", label: "English", emoji: "🇬🇧" },
  { value: "fr", label: "French", emoji: "🇫🇷" },
  { value: "de", label: "German", emoji: "🇩🇪" },
  { value: "es", label: "Spanish", emoji: "🇪🇸" },
  { value: "it", label: "Italian", emoji: "🇮🇹" },
  { value: "pt", label: "Portuguese", emoji: "🇵🇹" },
];

/** Select with custom rendering for complex option display. */
export const SelectCustomRenderingDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-custom-rendering",
    label: "Language",
    className: "w-[200px]",
    renderValue: (value: string) => {
      const language = languages.find((l) => l.value === value);
      return h.span.children(
        textRuns(
          h,
          "select-custom-rendering-value",
          language?.emoji ?? "",
          " ",
          language?.label ?? "",
        ),
      );
    },
    defaultValue: "en",
    children: (select) =>
      languages.map((language) =>
        Select.Option(h, select, {
          value: language.value,
          children: `${language.emoji} ${language.label}`,
        }),
      ),
  });

/** Select in loading state. */
export const SelectLoadingDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-loading",
    "aria-label": "Loading select",
    className: "w-[200px]",
    loading: true,
  });

const LoadingDataMessage = UiSchema.TaggedEnum({ Loaded: {} });

// React's `setTimeout(..., 2000)` in a mount effect.
const LoadData = Command.make("SelectLoadingDataDemo.load", { args: {} }, () =>
  Effect.sleep("2 seconds").pipe(Effect.as(LoadingDataMessage.Loaded())),
);

const SelectLoadingData = Html.component({
  name: "SelectLoadingDataDemo",
  props: Schema.Struct({}),
  model: Schema.Struct({
    loading: Schema.Boolean,
    data: Schema.NullOr(Schema.Array(Schema.String)),
  }),
  message: LoadingDataMessage,
}).make({
  init: ($) => $.set({ loading: true, data: null }).run(LoadData.make({})),
  update: ($, message) =>
    LoadingDataMessage.match(message, {
      Loaded: () =>
        $.set({
          loading: false,
          data: ["Visal", "John", "Alice", "Michael", "Sok"],
        }),
    }),
  view: (h, model) => {
    const items = model.data?.reduce(
      (acc, item) => {
        acc[item] = item;
        return acc;
      },
      {} as Record<string, string>,
    );
    return Select(h, {
      label: "Assignee",
      className: "w-[200px]",
      loading: model.loading,
      defaultValue: null,
      placeholder: "Select assignee",
      items,
    });
  },
});

/** Select that loads data asynchronously. */
export const SelectLoadingDataDemo = <M>(h: Html.H<M>) =>
  (SelectLoadingData as any)(h, {});

/** Multi-select for choosing multiple values. */
export const SelectMultipleDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-multiple",
    label: "Visible Columns",
    className: "w-[250px]",
    multiple: true,
    renderValue: (value: ReadonlyArray<string>) => {
      if (value.length > 3) {
        return h.span
          .class("line-clamp-1")
          .children(
            value.slice(0, 2).join(", ") + ` and ${value.length - 2} more`,
          );
      }
      return h.span.children(value.join(", "));
    },
    defaultValue: ["Name", "Location", "Size"],
    children: (select) => [
      Select.Option(h, select, { value: "Name", children: "Name" }),
      Select.Option(h, select, { value: "Location", children: "Location" }),
      Select.Option(h, select, { value: "Size", children: "Size" }),
      Select.Option(h, select, { value: "Read", children: "Read" }),
      Select.Option(h, select, { value: "Write", children: "Write" }),
      Select.Option(h, select, { value: "CreatedAt", children: "Created At" }),
    ],
  });

/** Multi-select with long option names to test overflow handling. */
export const SelectMultipleOverflowDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-multiple-overflow",
    label: "Compliance Frameworks",
    className: "w-[280px]",
    multiple: true,
    defaultValue: [
      "European Union Privacy Regulation",
      "California Consumer Protection Act",
    ],
    children: (select) =>
      [
        "European Union Privacy Regulation",
        "California Consumer Protection Act",
        "Health Insurance Portability Act",
        "Payment Card Industry Standard",
      ].map((value) => Select.Option(h, select, { value, children: value })),
  });

/** Multi-select with a custom indicator badge showing selection count. */
export const SelectMultipleWithIndicatorDemo = <M>(h: Html.H<M>) => {
  const allOptions = [
    { value: "bug", label: "Bug" },
    { value: "feature", label: "Feature Request" },
    { value: "docs", label: "Documentation" },
    { value: "performance", label: "Performance Issue" },
    { value: "security", label: "Security Vulnerability" },
  ];

  return Select(h, {
    key: "select-multiple-indicator",
    label: "Issue Types",
    className: "w-[220px]",
    multiple: true,
    renderValue: (selected: ReadonlyArray<string>) =>
      h.span
        .class("flex items-center gap-2")
        .children(
          h.span.children("Issue Types"),
          selected.length > 0 &&
            Badge(h, { variant: "neutral", children: String(selected.length) }),
        ),
    defaultValue: ["bug", "feature"],
    children: (select) =>
      allOptions.map((option) =>
        Select.Option(h, select, {
          value: option.value,
          children: option.label,
        }),
      ),
  });
};

const authors = [
  { id: 1, name: "John Doe", title: "Programmer" },
  { id: 2, name: "Alice Smith", title: "Software Engineer" },
  { id: 3, name: "Michael Chan", title: "UI/UX Designer" },
  { id: 4, name: "Sok Dara", title: "DevOps Engineer" },
  { id: 5, name: "Emily Johnson", title: "Product Manager" },
  { id: 6, name: "Visal In", title: "System Engineer" },
  { id: 7, name: "Laura Kim", title: "Technical Writer" },
];

/** Select with complex object values and custom option rendering. */
export const SelectComplexDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-complex",
    label: "Author",
    description: "Select the primary author for this document",
    placeholder: "Select an author",
    className: "w-[200px]",
    defaultValue: null,
    renderValue: (id: string) =>
      authors.find((author) => String(author.id) === id)?.name,
    children: (select) =>
      authors.map((author) =>
        // TODO(select): Select.Option only takes a string label, so React's name/title row (<div><Text/><Text variant="secondary"/></div>) can't be drawn.
        Select.Option(h, select, {
          value: String(author.id),
          children: author.name,
        }),
      ),
  });

interface Region {
  value: string;
  label: string;
  disabled?: boolean;
}

const regions: Region[] = [
  { value: "us-east", label: "US East" },
  { value: "us-west", label: "US West" },
  { value: "eu-west", label: "EU West", disabled: true },
  { value: "ap-south", label: "AP South", disabled: true },
];

// TODO(select): with options as children, the trigger shows the selected value, not the option's label as Base UI does for object values.
/** Select with disabled options that cannot be selected. */
export const SelectDisabledOptionsDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-disabled-options",
    label: "Deployment Region",
    placeholder: "Choose a region...",
    className: "w-[250px]",
    defaultValue: null,
    children: (select) =>
      regions.map((region) =>
        Select.Option(h, select, {
          value: region.value,
          disabled: region.disabled,
          children: region.label,
        }),
      ),
  });

/** Select using the items prop with disabled descriptors. */
export const SelectDisabledItemsDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-disabled-items",
    label: "Plan",
    className: "w-[200px]",
    defaultValue: "free",
    items: {
      free: "Free",
      pro: "Pro",
      business: { label: "Business", disabled: true },
      enterprise: { label: "Enterprise", disabled: true },
    },
  });

/** Select with grouped options and separators. */
const foods = {
  fruits: [
    { value: "apple", label: "Apple" },
    { value: "banana", label: "Banana" },
    { value: "cherry", label: "Cherry" },
  ],
  vegetables: [
    { value: "carrot", label: "Carrot" },
    { value: "broccoli", label: "Broccoli" },
    { value: "spinach", label: "Spinach" },
  ],
};

/** Select with grouped options organized under labeled headers. */
export const SelectGroupedDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-grouped",
    label: "Food",
    placeholder: "Pick a food...",
    className: "w-[220px]",
    defaultValue: null,
    children: (select) => [
      Select.Group(h, select, {
        children: [
          Select.GroupLabel(h, select, { children: "Fruits" }),
          ...foods.fruits.map((food) =>
            Select.Option(h, select, {
              value: food.value,
              children: food.label,
            }),
          ),
        ],
      }),
      Select.Separator(h, select),
      Select.Group(h, select, {
        children: [
          Select.GroupLabel(h, select, { children: "Vegetables" }),
          ...foods.vegetables.map((food) =>
            Select.Option(h, select, {
              value: food.value,
              children: food.label,
            }),
          ),
        ],
      }),
    ],
  });

/** Select combining groups, separators, and disabled options. */
const serverRegions = {
  available: [
    { value: "us-east-1", label: "US East (N. Virginia)" },
    { value: "us-west-2", label: "US West (Oregon)" },
    { value: "eu-west-1", label: "EU West (Ireland)" },
  ],
  unavailable: [
    { value: "ap-south-1", label: "AP South (Mumbai)" },
    { value: "sa-east-1", label: "SA East (São Paulo)" },
  ],
};

/** Grouped select with disabled options and info tooltips. */
export const SelectGroupedWithDisabledDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-grouped-disabled",
    label: "Server Region",
    placeholder: "Select a region...",
    className: "w-[260px]",
    defaultValue: null,
    children: (select) => [
      Select.Group(h, select, {
        children: [
          Select.GroupLabel(h, select, { children: "Available" }),
          ...serverRegions.available.map((region) =>
            Select.Option(h, select, {
              value: region.value,
              children: region.label,
            }),
          ),
        ],
      }),
      Select.Separator(h, select),
      Select.Group(h, select, {
        children: [
          Select.GroupLabel(h, select, { children: "Unavailable" }),
          ...serverRegions.unavailable.map((region) =>
            Select.Option(h, select, {
              value: region.value,
              disabled: true,
              children: region.label,
            }),
          ),
        ],
      }),
    ],
  });

// Generate 50 items for long list scrolling test
const longListItems = Array.from({ length: 50 }, (_, i) => ({
  value: `item-${i + 1}`,
  label: `Option ${i + 1}`,
}));

/** Select with a long list to test popup scrolling behavior. */
export const SelectLongListDemo = <M>(h: Html.H<M>) =>
  Select(h, {
    key: "select-long-list",
    label: "Long List Select",
    description: "Tests scrolling behavior with many options",
    placeholder: "Choose an option...",
    className: "w-[220px]",
    defaultValue: null,
    children: (select) =>
      longListItems.map((item) =>
        Select.Option(h, select, { value: item.value, children: item.label }),
      ),
  });

const planets = {
  mercury: "Mercury",
  venus: "Venus",
  earth: "Earth",
  mars: "Mars",
  jupiter: "Jupiter",
  saturn: "Saturn",
  uranus: "Uranus",
};

/**
 * Use `side` and `align` to pin the popup. Placement still flips automatically
 * when the chosen side runs out of room.
 */
export const SelectPlacementDemo = <M>(h: Html.H<M>) =>
  h.div.class("grid gap-4 sm:grid-cols-2").children(
    Select(h, {
      key: "select-placement-bottom",
      label: "side=bottom (default)",
      className: "w-[200px]",
      defaultValue: "earth",
      items: planets,
    }),
    Select(h, {
      key: "select-placement-top",
      label: "side=top",
      side: "top",
      className: "w-[200px]",
      defaultValue: "earth",
      items: planets,
    }),
    Select(h, {
      key: "select-placement-end",
      label: "align=end",
      align: "end",
      className: "w-[200px]",
      defaultValue: "earth",
      items: planets,
    }),
    Select(h, {
      key: "select-placement-offset",
      label: "sideOffset=12",
      sideOffset: 12,
      className: "w-[200px]",
      defaultValue: "earth",
      items: planets,
    }),
  );

/**
 * `alignItemWithTrigger` overlays the popup on the trigger so the selected
 * option sits directly on top of it, like a native `<select>`. Options before
 * the selection render above the trigger and the rest below. Open the second
 * select — "Mars" is selected mid-list, so the popup extends in both
 * directions. Falls back to normal anchored placement when space runs out.
 */
export const SelectDynamicPlacementDemo = <M>(h: Html.H<M>) =>
  h.div.class("flex flex-wrap items-start gap-8").children(
    Select(h, {
      key: "select-dynamic-anchored",
      label: "Anchored (default)",
      description: "Opens below the trigger",
      className: "w-[200px]",
      defaultValue: "mars",
      items: planets,
    }),
    Select(h, {
      key: "select-dynamic-aligned",
      label: "Aligned to selection",
      description: "Selected option lands on the trigger",
      alignItemWithTrigger: true,
      className: "w-[200px]",
      defaultValue: "mars",
      items: planets,
    }),
  );
