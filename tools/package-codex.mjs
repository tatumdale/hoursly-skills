import { execFileSync } from "node:child_process";
// Build the native Codex layout separately. A portable root plugin.json
// changes how Codex loads the package and budgets its MCP declarations.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../", import.meta.url));
const src = join(root, "plugins/hoursly");
const out = join(root, "dist/codex");
const name = "hoursly-codex";
const server = "hoursly_codex";
const dest = join(out, name);
const read = path => JSON.parse(readFileSync(path, "utf8"));
function write(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
}
const { extensions, $schema, ...manifest } = read(join(src, "plugin.json"));
const endpoint = read(join(src, "mcp.json")).mcpServers["hoursly-plugin"].url;
assert.equal(endpoint, "https://mcp.hoursly.app/mcp");
rmSync(out, { recursive: true, force: true });
mkdirSync(join(dest, ".codex-plugin"), { recursive: true });
mkdirSync(join(out, ".agents/plugins"), { recursive: true });
for (const folder of ["assets", "skills"]) {
  cpSync(join(src, folder), join(dest, folder), { recursive: true });
}
for (const file of readdirSync(join(dest, "skills"), { recursive: true })) {
  if (!/\.(md|yaml)$/.test(file)) continue;
  const path = join(dest, "skills", file);
  writeFileSync(path, readFileSync(path, "utf8").replaceAll("hoursly-plugin", server));
}
const version = "0.4.10";
write(join(dest, ".codex-plugin/plugin.json"), {
  ...manifest, name, version, skills: "./skills", mcpServers: "./.mcp.json",
  interface: { ...extensions["com.openai"].interface, displayName: "Hoursly Codex",
    shortDescription: "Review work · v" + version }
});
write(join(dest, ".mcp.json"), {
  mcpServers: { [server]: { type: "http", url: endpoint } }
});
write(join(out, ".agents/plugins/marketplace.json"), {
  name: "hoursly-native", plugins: [{ name, source: { source: "local", path: "./" + name },
    policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: "Productivity" }]
});

const skills = readdirSync(join(dest, "skills"), { withFileTypes: true })
  .filter(entry => entry.isDirectory());
assert.ok(skills.length > 0);
for (const skill of skills) {
  const config = join(dest, "skills", skill.name, "agents/openai.yaml");
  assert.ok(readFileSync(config, "utf8").includes(`value: "${server}"`), config);
}
assert.ok(!readdirSync(dest).includes("plugin.json"));
cpSync(join(root, "LICENSE"), join(dest, "LICENSE"));
const archive = join(root, "dist", name + "-" + version + ".zip");
rmSync(archive, { force: true });
execFileSync("zip", ["-qr", archive, ".agents", name, "-x", "*/__pycache__/*", "*.DS_Store"], { cwd: out });
console.log(`Packaged ${skills.length} skills in ${archive}`);
