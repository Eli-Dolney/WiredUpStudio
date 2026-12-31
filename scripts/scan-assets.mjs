import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

// Local authoring machines only. CI builds use the reviewed, checked-in index.
const config = "asset-library.local";
const library = process.env.ASSET_LIBRARY || (existsSync(config) && readFileSync(config, "utf8").trim());
if (library) {
  const result = spawnSync(process.env.PYTHON || (process.platform === "win32" ? "python" : "python3"),
    ["scripts/index-assets.py", library], { stdio: "inherit" });
  if (result.error || result.status) console.warn("Asset scan incomplete. Using the saved inventory.");
}
