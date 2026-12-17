// React reference for the fixtures, until packages/kumo-parity lands:
// http://localhost:4401/?id=<fixture id>&theme=light|dark renders one
// fixture with packages/kumo, like the docs app's /fixture/<theme>/<id>.
import * as React from "react";
import { createRoot } from "react-dom/client";
import * as Phosphor from "@phosphor-icons/react";
import * as Kumo from "../../kumo/src/index.ts";
import { fixtureById } from "../src/fixtures/index.ts";
import { makeDemos } from "./demos.ts";
import { makeNavigationDemos } from "./navigation-demos.ts";

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" &&
  v !== null &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));
const reactProp = (value: unknown): unknown => {
  // `{ node }`: a rendered node, such as an icon element; arrays and plain
  // records are walked, for props like MenuBar's `options`.
  if (isRecord(value) && "node" in value) return reactNode(value.node as any);
  if (Array.isArray(value)) return value.map(reactProp);
  if (
    isRecord(value) &&
    typeof value.icon !== "string" &&
    typeof value.component !== "string"
  )
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, reactProp(v)]),
    );
  if (isRecord(value) && typeof value.icon === "string") {
    const name = value.icon.endsWith("Icon") ? value.icon : `${value.icon}Icon`;
    return (Phosphor as Record<string, unknown>)[name];
  }
  if (isRecord(value) && typeof value.component === "string")
    return reactNode(value);
  return value;
};
const reactNode = (node: any): any => {
  if (node === undefined) return undefined;
  if (Array.isArray(node)) return node.map(reactNode);
  if (typeof node === "string" || typeof node === "number") return node;
  if ("icon" in node) return React.createElement(reactProp(node) as any);
  const { component, props = {}, children } = node;
  // A lowercase `component` is an HTML element, such as a demo's `main`.
  const type = /^[a-z]/.test(component)
    ? component
    : component.split(".").reduce((o: any, k: string) => o?.[k], {
        ...Kumo,
        ...makeDemos(React, Kumo),
        ...makeNavigationDemos(React, Kumo),
      });
  const resolved: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props as object))
    resolved[k] = reactProp(v);
  return React.createElement(
    type,
    resolved,
    ...([] as any[]).concat(reactNode(children) ?? []),
  );
};

const params = new URLSearchParams(location.search);
document.documentElement.dataset.mode = params.get("theme") ?? "light";
const fixture = fixtureById.get(params.get("id") ?? "");
const root = document.getElementById("fixture-root")!;
if (fixture) {
  root.dataset.fixtureId = fixture.id;
  createRoot(root).render(reactNode(fixture));
} else root.dataset.missing = "unknown-fixture";
