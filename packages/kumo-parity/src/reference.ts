import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PACKAGE_DIR, REPO_DIR } from "./paths.ts";

/** The version behind the npm `latest` tag. */
export async function resolveKumoVersion(): Promise<string> {
  const response = await fetch(
    "https://registry.npmjs.org/@cloudflare/kumo/latest",
  );
  if (!response.ok)
    throw new Error(`npm registry: ${response.status} ${response.statusText}`);
  const { version } = (await response.json()) as { version: string };
  return version;
}

export const referencePackageDir = () =>
  fs.realpathSync(path.join(PACKAGE_DIR, "node_modules/@cloudflare/kumo"));

function installedVersion(): string | undefined {
  try {
    return (
      JSON.parse(
        fs.readFileSync(
          path.join(referencePackageDir(), "package.json"),
          "utf8",
        ),
      ) as { version: string }
    ).version;
  } catch {
    return undefined;
  }
}

/**
 * Make sure the workspace has `@cloudflare/kumo@<latest>` from npm (the
 * dependency is the `latest` tag, and `pnpm-workspace.yaml` exempts it from
 * `minimumReleaseAge`). Updates the lockfile when a newer release is out.
 */
export function ensureReference(version: string): string {
  if (installedVersion() !== version) {
    console.log(
      `Updating @cloudflare/kumo ${installedVersion() ?? "(none)"} → ${version}`,
    );
    execFileSync(
      "pnpm",
      ["--filter", "@kumo-effect/parity", "update", "@cloudflare/kumo@latest"],
      { cwd: REPO_DIR, stdio: "inherit" },
    );
  }
  const installed = installedVersion();
  if (installed !== version)
    throw new Error(
      `Expected @cloudflare/kumo@${version}, found ${installed ?? "nothing"}`,
    );
  return referencePackageDir();
}
