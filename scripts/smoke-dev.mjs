import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const host = "127.0.0.1";
const port = 3000;
const url = `http://${host}:${port}/`;
const nextCli = fileURLToPath(
  new URL("../node_modules/next/dist/bin/next", import.meta.url),
);
const child = spawn(
  process.execPath,
  [nextCli, "dev", "--hostname", host, "--port", String(port)],
  {
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  },
);

child.stdout.pipe(process.stdout);
child.stderr.pipe(process.stderr);

function stop() {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
      stdio: "ignore",
    });
  } else {
    process.kill(-child.pid, "SIGTERM");
  }
}

async function waitForHomepage() {
  const deadline = Date.now() + 120_000;
  let lastError;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Development server exited with code ${child.exitCode}.`);
    }

    try {
      const response = await fetch(url);
      if (response.status !== 200) {
        throw new Error(`Expected HTTP 200, received ${response.status}.`);
      }
      const body = await response.text();
      if (!body.includes("Kronosight")) {
        throw new Error("Homepage response did not contain Kronosight.");
      }
      console.log(`Smoke test passed: ${url} returned HTTP 200.`);
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
  }

  throw new Error(`Development server was not ready: ${lastError}`);
}

try {
  await waitForHomepage();
} finally {
  stop();
}
