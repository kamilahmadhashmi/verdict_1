import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

const checks = [
  {
    name: "Hallmark sloplint (modern-minimal / app / floor)",
    args: [
      path.join(here, "sloplint.mjs"),
      "app",
      "components",
      "--genre",
      "modern-minimal",
      "--scope",
      "app",
      "--tier",
      "floor",
    ],
  },
  {
    name: "Studio-Groei slop-scan (strict)",
    args: [path.join(here, "slop-scan.mjs"), "app", "components", "--strict"],
  },
];

let failed = false;
for (const chk of checks) {
  console.log(`\n==> Running ${chk.name}`);
  const res = spawnSync(process.execPath, chk.args, {
    cwd: root,
    stdio: "inherit",
  });
  if (res.status !== 0) {
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
