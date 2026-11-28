import { spawn } from "node:child_process";
import { formatReport, GATE_CONDITIONS, PROJECT_KEY } from "./sonar-report.mjs";

const IMAGE = "sonarqube:26.11.0.134175-community";
const CONTAINER = "personal-website-sonar";
const PORT = Number(process.env.SONAR_PORT ?? 9001);
const HOST_URL = `http://localhost:${PORT}`;
const ADMIN = "admin:admin";
const BOOT_TIMEOUT_MS = 300_000;
const KEEP_ALIVE = process.env.SONAR_KEEP_ALIVE === "1";
const AUTHORIZATION = `Basic ${Buffer.from(ADMIN).toString("base64")}`;

const GATE_NAME = PROJECT_KEY;

async function post(path, body) {
  const response = await fetch(`${HOST_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: AUTHORIZATION,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(body),
  });

  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
}

async function call(path) {
  const response = await fetch(`${HOST_URL}${path}`, {
    headers: { Authorization: AUTHORIZATION },
  });

  return response.json();
}

async function installGate() {
  await post("/api/qualitygates/create", { name: GATE_NAME });

  const seeded = await call(`/api/qualitygates/show?name=${GATE_NAME}`);

  await Promise.all(
    (seeded.conditions ?? []).map((condition) =>
      post("/api/qualitygates/delete_condition", { id: condition.id }),
    ),
  );

  await Promise.all(
    GATE_CONDITIONS.map((condition) =>
      post("/api/qualitygates/create_condition", {
        gateName: GATE_NAME,
        ...condition,
      }),
    ),
  );

  await post("/api/qualitygates/set_as_default", { name: GATE_NAME });
}

async function installQualityProfiles() {
  await Promise.all(
    ["js", "ts", "css", "json"].map((language) =>
      post("/api/qualityprofiles/set_default", {
        language,
        qualityProfile: "Sonar way comprehensive",
      }),
    ),
  );
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with ${code}`));
    });
  });
}

function capture(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args);
    let output = "";

    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.on("error", reject);
    child.on("close", () => resolve(output));
  });
}

async function containerIsRunning() {
  const output = await capture("docker", [
    "ps",
    "--filter",
    `name=^${CONTAINER}$`,
    "--format",
    "{{.Names}}",
  ]);

  return output.trim().length > 0;
}

async function removeContainer() {
  try {
    await run("docker", ["rm", "-f", CONTAINER]);
  } catch {
    // The instance may never have come up.
  }
}

async function waitUntilReady(deadline = Date.now() + BOOT_TIMEOUT_MS) {
  if (Date.now() >= deadline) {
    throw new Error(
      `the instance was not ready within ${BOOT_TIMEOUT_MS / 1000}s`,
    );
  }

  if (!(await containerIsRunning())) {
    throw new Error("the container stopped before it finished starting");
  }

  try {
    const response = await fetch(`${HOST_URL}/api/system/status`);
    const body = await response.json();

    if (body.status === "UP") return;
  } catch {
    // Not listening yet.
  }

  await new Promise((resolve) => setTimeout(resolve, 2000));

  return waitUntilReady(deadline);
}

async function generateToken() {
  const response = await fetch(`${HOST_URL}/api/user_tokens/generate`, {
    method: "POST",
    headers: {
      Authorization: AUTHORIZATION,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      name: "personal-website-scan",
      login: "admin",
      type: "GLOBAL_ANALYSIS_TOKEN",
    }),
  });

  if (!response.ok)
    throw new Error(`could not mint an analysis token: ${response.status}`);

  const body = await response.json();

  if (typeof body.token !== "string" || body.token.length === 0) {
    throw new Error("the instance accepted the request but returned no token");
  }

  return body.token;
}

async function assertGatePassed() {
  const status = await call(
    `/api/qualitygates/project_status?projectKey=${PROJECT_KEY}`,
  );

  if (status.projectStatus?.status !== "OK") {
    throw new Error(
      `the quality gate said ${status.projectStatus?.status ?? "nothing"}`,
    );
  }
}

async function generateCoverage() {
  console.log("Generating coverage for the scanner to read.");

  await run("npx", ["vitest", "run", "--coverage"]);
}

async function report() {
  const measures = await call(
    `/api/measures/component?component=${PROJECT_KEY}&metricKeys=duplicated_lines_density,duplicated_blocks,coverage,bugs,vulnerabilities,code_smells`,
  );
  const tree = await call(
    `/api/measures/component_tree?component=${PROJECT_KEY}&metricKeys=duplicated_lines_density,duplicated_lines&qualifiers=FIL&ps=500`,
  );
  const issues = await call(
    `/api/issues/search?componentKeys=${PROJECT_KEY}&ps=500`,
  );
  const gate = await call(
    `/api/qualitygates/project_status?projectKey=${PROJECT_KEY}`,
  );

  const duplicatedFiles = (tree.components ?? [])
    .filter((component) =>
      (component.measures ?? []).some(
        (measure) => Number.parseFloat(measure.value) > 0,
      ),
    )
    .map((component) => ({
      path: component.path,
      density:
        component.measures?.find(
          (measure) => measure.metric === "duplicated_lines_density",
        )?.value ?? "?",
      lines:
        component.measures?.find(
          (measure) => measure.metric === "duplicated_lines",
        )?.value ?? "?",
    }));

  console.log(
    formatReport(
      {
        metrics: measures.component?.measures ?? [],
        duplicatedFiles,
        issues: issues.issues ?? [],
        totalIssues: issues.total ?? issues.issues?.length ?? 0,
        gateStatus: gate.projectStatus?.status ?? "FAILED",
      },
      { color: Boolean(process.stdout.isTTY) && !process.env.NO_COLOR },
    ),
  );
}

async function stop() {
  if (KEEP_ALIVE) {
    console.log(
      `\nLeft running for inspection at ${HOST_URL}, signing in as admin/admin.`,
    );
    console.log(`The project is at ${HOST_URL}/dashboard?id=${PROJECT_KEY}`);
    console.log(`When you are done: docker rm -f ${CONTAINER}`);
    return;
  }

  console.log("\nRemoving the instance.");
  await removeContainer();
}

async function main() {
  await generateCoverage();

  const existing = await capture("docker", [
    "ps",
    "-a",
    "--filter",
    `name=^${CONTAINER}$`,
    "--format",
    "{{.Names}}",
  ]);

  if (existing.trim())
    throw new Error(
      `${CONTAINER} already exists; run docker rm -f ${CONTAINER}`,
    );

  console.log(`Starting ${IMAGE} on ${HOST_URL}.`);
  await run("docker", [
    "run",
    "--detach",
    "--rm",
    "--name",
    CONTAINER,
    "--publish",
    `127.0.0.1:${PORT}:9000`,
    "--env",
    "SONAR_WEB_JAVAOPTS=-Xmx1G",
    "--env",
    "SONAR_ES_JAVAOPTS=-Xmx512m",
    IMAGE,
  ]);

  let failure = null;

  try {
    console.log("Waiting for the instance to be ready.");
    await waitUntilReady();

    const token = await generateToken();
    await installGate();
    await installQualityProfiles();
    console.log("Instance ready. Analysing.");

    await run("npx", [
      "sonar-scanner-npm",
      `-Dsonar.host.url=${HOST_URL}`,
      `-Dsonar.token=${token}`,
    ]);
    await assertGatePassed();
  } catch (error) {
    failure = error;
  }

  try {
    await report();
  } catch {
    // The instance never came up far enough to be asked.
  }

  await stop();
  if (failure !== null) throw failure;
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
