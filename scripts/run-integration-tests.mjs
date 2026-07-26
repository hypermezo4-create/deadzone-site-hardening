import { spawn } from "node:child_process";

const root = process.cwd();
const port = Number.parseInt(process.env.TEST_PORT || "3031", 10);
const baseUrl = `http://127.0.0.1:${port}`;
const startupTimeoutMs = Number.parseInt(process.env.TEST_STARTUP_TIMEOUT_MS || "60000", 10);
const integrationScripts = [
  "scripts/verify-devices-page.mjs",
  "scripts/verify-download-routes.mjs",
  "scripts/verify-download-legacy-redirects.mjs",
  "scripts/verify-guide-page.mjs",
  "scripts/verify-premium-page.mjs",
  "scripts/verify-showcase-page.mjs",
  "scripts/verify-status-page.mjs",
  "scripts/verify-support-pages.mjs",
  "scripts/verify-security-headers.mjs",
  "scripts/verify-release-platform.mjs",
];

let server;
let serverOutput = "";
let shuttingDown = false;

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env: { ...process.env, BASE_URL: baseUrl, ...options.env },
      stdio: options.stdio || "inherit",
      detached: options.detached || false,
    });

    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} ${args.join(" ")} exited with ${signal || code}`));
    });
  });
}

async function waitForServer() {
  const deadline = Date.now() + startupTimeoutMs;
  let lastError;

  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Next.js server exited before becoming ready (code ${server.exitCode})`);
    }

    try {
      const response = await fetch(baseUrl, { signal: AbortSignal.timeout(2500) });
      if (response.ok) return;
      lastError = new Error(`readiness check returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Next.js server did not become ready within ${startupTimeoutMs}ms: ${lastError?.message || "unknown error"}`);
}

async function stopServer() {
  if (!server || server.exitCode !== null || shuttingDown) return;
  shuttingDown = true;

  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    server.kill("SIGTERM");
  }

  await Promise.race([
    new Promise((resolve) => server.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);

  if (server.exitCode === null) {
    try {
      process.kill(-server.pid, "SIGKILL");
    } catch {
      server.kill("SIGKILL");
    }
  }
}

async function main() {
  console.log(`Starting production verification server at ${baseUrl}`);
  server = spawn("npm", ["run", "start", "--", "-p", String(port)], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });

  const collect = (chunk) => {
    serverOutput += chunk.toString();
    if (serverOutput.length > 12000) serverOutput = serverOutput.slice(-12000);
  };
  server.stdout.on("data", collect);
  server.stderr.on("data", collect);

  await waitForServer();
  console.log("Production server is ready. Running integration checks...");

  for (const script of integrationScripts) {
    console.log(`\n--- ${script}`);
    await run(process.execPath, [script, baseUrl]);
  }

  console.log(`\nAll ${integrationScripts.length} integration checks passed.`);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await stopServer();
    process.exit(128 + (signal === "SIGINT" ? 2 : 15));
  });
}

main()
  .catch(async (error) => {
    console.error(`Integration verification failed: ${error.message}`);
    if (serverOutput) console.error(`\nNext.js server output:\n${serverOutput}`);
    process.exitCode = 1;
  })
  .finally(stopServer);
