// Starts the built site, crawls it, stops it again. Extra arguments go to crawl.mjs.
import { spawn, spawnSync } from "node:child_process";

const port = process.env.PORT ?? "3917";
const url = `http://localhost:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], { stdio: ["ignore", "ignore", "inherit"] });
let code = 1;
try {
  for (let i = 0; ; i++) {
    if (server.exitCode !== null) throw new Error(`The site did not start. Is port ${port} in use?`);
    if (await fetch(`${url}/robots.txt`).then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error("The site did not start in 30 seconds");
    await new Promise((r) => setTimeout(r, 500));
  }
  code = spawnSync(process.execPath, ["scripts/crawl.mjs", url, ...process.argv.slice(2)], { stdio: "inherit" }).status ?? 1;
} finally {
  server.kill();
}
process.exit(code);
