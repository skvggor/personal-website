export const PROJECT_KEY = "personal-website";

export const GATE_CONDITIONS = [
  { metric: "bugs", op: "GT", error: "0", label: "bugs" },
  { metric: "vulnerabilities", op: "GT", error: "0", label: "vulnerabilities" },
  {
    metric: "coverage",
    op: "LT",
    error: "80",
    label: "coverage",
    percent: true,
  },
  {
    metric: "duplicated_lines_density",
    op: "GT",
    error: "0",
    label: "duplication",
    percent: true,
  },
  { metric: "code_smells", op: "GT", error: "0", label: "code smells" },
];

const TYPES = ["BUG", "VULNERABILITY", "CODE_SMELL", "SECURITY_HOTSPOT"];
const SEVERITIES = new Set(["BLOCKER", "CRITICAL", "MAJOR", "MINOR", "INFO"]);
const TYPE_LABELS = {
  BUG: "BUGS",
  VULNERABILITY: "VULNERABILITIES",
  CODE_SMELL: "CODE SMELLS",
  SECURITY_HOTSPOT: "SECURITY HOTSPOTS",
};
const SEVERITY_COLORS = {
  BLOCKER: 91,
  CRITICAL: 31,
  MAJOR: 33,
  MINOR: 36,
  INFO: 90,
};

function paint(text, codes, color) {
  if (!color) return text;

  const list = Array.isArray(codes) ? codes : [codes];

  return `\x1b[${list.join(";")}m${text}\x1b[0m`;
}

function normalizeMessage(message) {
  return message.replace(/'[^']+'|"[^"]+"/g, "'…'");
}

function fileName(component) {
  return (component ?? "").replace(`${PROJECT_KEY}:`, "") || "unknown";
}

function conditionIsMet(condition, value) {
  return condition.op === "GT"
    ? value <= Number(condition.error)
    : value >= Number(condition.error);
}

function formatValue(condition, value) {
  return condition.percent ? `${value.toFixed(1)}%` : String(value);
}

function formatTarget(condition) {
  const suffix = condition.percent ? "%" : "";

  return condition.op === "GT"
    ? `max ${condition.error}${suffix}`
    : `min ${condition.error}${suffix}`;
}

function groupIssues(issues) {
  const grouped = new Map();

  for (const issue of issues) {
    const type = issue.type ?? "CODE_SMELL";
    const severity = issue.severity ?? "MAJOR";
    const message = normalizeMessage(issue.message ?? "");

    if (!grouped.has(type)) grouped.set(type, new Map());

    const severities = grouped.get(type);

    if (!severities.has(severity)) severities.set(severity, new Map());

    const messages = severities.get(severity);

    if (!messages.has(message)) messages.set(message, []);

    messages.get(message).push(issue);
  }

  return grouped;
}

function countGroup(group) {
  return [...group.values()].reduce(
    (total, issues) => total + issues.length,
    0,
  );
}

function locationsFor(issues) {
  const files = new Map();

  for (const issue of issues) {
    const file = fileName(issue.component);

    if (!files.has(file)) files.set(file, []);

    const lines = files.get(file);

    if (typeof issue.line === "number" && !lines.includes(issue.line))
      lines.push(issue.line);
  }

  return [...files].map(([file, lines]) => [
    file,
    lines.sort((left, right) => left - right),
  ]);
}

function formatGate(lines, metrics, gateStatus, color) {
  const values = new Map(
    metrics.map((metric) => [metric.metric, metric.value]),
  );

  const passed = gateStatus === "OK";

  lines.push(
    `GATE  ${paint(passed ? "PASSED" : "FAILED", passed ? 32 : 31, color)}`,
  );

  for (const condition of GATE_CONDITIONS) {
    const value = Number(values.get(condition.metric) ?? 0);
    const conditionMet = conditionIsMet(condition, value);

    lines.push(
      `  ${condition.label.padEnd(24)} ${formatValue(condition, value).padStart(7)} / ${formatTarget(condition).padEnd(9)} ${paint(conditionMet ? "✓" : "✗", conditionMet ? 32 : 31, color)}`,
    );
  }
}

function formatDuplication(lines, duplicatedFiles, color) {
  lines.push("", "DUPLICATION");

  if (duplicatedFiles.length === 0) {
    lines.push(paint("  none", 90, color));

    return;
  }

  for (const file of duplicatedFiles) {
    lines.push(`  ${file.path}: ${file.density}% (${file.lines} lines)`);
  }
}

function formatMessageGroup(lines, message, group, color) {
  const count = group.length > 1 ? paint(` (${group.length})`, 90, color) : "";
  lines.push(`      ${message}${count}`);

  for (const [file, issueLines] of locationsFor(group)) {
    lines.push(paint(`        ${file}:${issueLines.join(",")}`, 90, color));
  }
}

function formatSeverityGroup(lines, severity, messages, color) {
  lines.push(
    `    ${paint(severity, SEVERITY_COLORS[severity] ?? 37, color)}  ${countGroup(messages)}`,
  );

  for (const [message, group] of messages) {
    formatMessageGroup(lines, message, group, color);
  }
}

function formatIssues(lines, issues, totalIssues, color) {
  lines.push("", `ISSUES  ${totalIssues} total`);

  const grouped = groupIssues(issues);

  for (const type of TYPES) {
    const severities = grouped.get(type);

    if (!severities) continue;

    const typeCount = [...severities.values()].reduce(
      (total, messages) => total + countGroup(messages),
      0,
    );
    lines.push(`  ${paint(TYPE_LABELS[type], [1, 36], color)}  ${typeCount}`);

    const orderedSeverities = [
      ...SEVERITIES,
      ...[...severities.keys()].filter((severity) => !SEVERITIES.has(severity)),
    ];

    for (const severity of orderedSeverities) {
      const messages = severities.get(severity);
      if (messages) formatSeverityGroup(lines, severity, messages, color);
    }
  }
}

function formatTopFiles(lines, issues) {
  const files = new Map();

  for (const issue of issues) {
    const file = fileName(issue.component);

    files.set(file, (files.get(file) ?? 0) + 1);
  }

  const top = [...files]
    .sort(
      (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
    )
    .slice(0, 8);
  if (top.length === 0) return;

  lines.push("", "TOP FILES");
  for (const [file, count] of top) {
    lines.push(`  ${String(count).padStart(3)}  ${file}`);
  }
}

export function formatReport(
  {
    metrics = [],
    duplicatedFiles = [],
    issues = [],
    totalIssues = issues.length,
    gateStatus,
  },
  { color = false } = {},
) {
  const lines = [paint("SONARQUBE REPORT", [1, 36], color), "─".repeat(64)];

  formatGate(lines, metrics, gateStatus, color);
  formatDuplication(lines, duplicatedFiles, color);
  formatIssues(lines, issues, totalIssues, color);
  formatTopFiles(lines, issues);

  return lines.join("\n");
}
