// Port of kumo-docs-astro/src/pages/accessibility.mdx (drafted by scripts/port-mdx.mjs).
import { definePage } from "../../lib/page.ts";

export default definePage({
  slug: "accessibility",
  title: "Accessibility",
  description:
    "Learn how to make the most of Kumo's accessibility features and guidelines.",
  content: (d) => {
    const { h } = d;
    return [
      h.p.children(
        "Accessibility is a top priority for Kumo. Built on ",
        h.a
          .attr("href", "https://base-ui.com/react/overview/accessibility")
          .children("Base UI"),
        ", Kumo components handle many complex accessibility details including ARIA attributes, role attributes, pointer interactions, keyboard navigation, and focus management. The goal is to provide an accessible user experience out of the box, with intuitive APIs for configuration.",
      ),
      h.p.children(
        "This page highlights some of the key accessibility features of Kumo, as well as some ways you will need to augment the library, in order to ensure that your application is accessible to everyone.",
      ),
      d.h2("Keyboard Navigation"),
      h.p.children(
        "Kumo components adhere to the ",
        h.a
          .attr("href", "https://www.w3.org/WAI/ARIA/apg/")
          .children("WAI-ARIA Authoring Practices"),
        " to provide basic keyboard accessibility out of the box. This is critical for users who have difficulty using a pointer device, but it’s also important for users who prefer navigating with a keyboard or other input mode.",
      ),
      h.p.children(
        "Many components provide support for arrow keys, alphanumeric keys, ",
        h.kbd.children("Home"),
        ", ",
        h.kbd.children("End"),
        ", ",
        h.kbd.children("Enter"),
        ", and ",
        h.kbd.children("Esc"),
        ".",
      ),
      d.h2("Focus Management"),
      h.p.children(
        "Kumo components manage focus automatically following a user interaction. Additionally, some components provide props like ",
        h.code("initialFocus"),
        " and ",
        h.code("finalFocus"),
        ", to configure focus management.",
      ),
      h.p.children(
        "While Kumo components manage focus, it’s the developer’s responsibility to visually indicate focus. This is typically handled by styling the ",
        h.code(":focus"),
        " or ",
        h.code(":focus-visible"),
        " CSS pseudo-classes. ",
        h.a
          .attr(
            "href",
            "https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html",
          )
          .children("WCAG provides guidelines on focus appearance"),
        ".",
      ),
      d.h2("Color Contrast"),
      h.p.children(
        "When styling elements, it’s important to meet the minimum requirements for color contrast between each foreground element and its corresponding background element. Unless your application has strict requirements around compliance with current standards, consider adhering to ",
        h.a.attr("href", "https://www.myndex.com/APCA/").children("APCA"),
        ", which is slated to become the new standard in WCAG 3.",
      ),
      d.h2("Accessible Labels"),
      h.p.children(
        "Kumo provides components like ",
        h.code("Field"),
        ", ",
        h.code("Input"),
        ", and ",
        h.code("Checkbox"),
        " to automatically associate form controls. Additionally, you can use the native HTML ",
        h.code("<label>"),
        " element to provide context to corresponding inputs.",
      ),
      h.p.children(
        "Most applications will present custom controls that require accessible names provided by markup features such as ",
        h.code("alt"),
        ", ",
        h.code("aria-label"),
        " or ",
        h.code("aria-labelledby"),
        ". ",
        h.a
          .attr(
            "href",
            "https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/",
          )
          .children(
            "WAI-ARIA provides guidelines on providing accessible names to custom controls",
          ),
        ".",
      ),
      d.h2("Testing"),
      h.p.children(
        "Kumo components, built on Base UI, are tested on a broad spectrum of browsers, devices, platforms, screen readers, and environments to ensure accessibility across different user contexts.",
      ),
      h.hr,
      h.p.children(
        "For more detailed information about the accessibility features provided by Base UI, visit the ",
        h.a
          .attr("href", "https://base-ui.com/react/overview/accessibility")
          .children("official accessibility documentation"),
        ".",
      ),
    ];
  },
});
