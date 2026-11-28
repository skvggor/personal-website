import { describe, expect, it } from "vitest";
import { formatReport } from "./sonar-report.mjs";

describe("formatReport", () => {
  it("shows a passing gate with no issues", () => {
    const output = formatReport({
      metrics: [
        { metric: "bugs", value: "0" },
        { metric: "vulnerabilities", value: "0" },
        { metric: "coverage", value: "92.5" },
        { metric: "duplicated_lines_density", value: "0.0" },
        { metric: "code_smells", value: "0" },
      ],
      gateStatus: "OK",
    });

    expect(output).toContain("SONARQUBE REPORT");
    expect(output).toContain("GATE  PASSED");
    expect(output).toMatch(/coverage\s+92\.5%\s*\/\s*min 80%\s+✓/);
    expect(output).toMatch(/code smells\s+0\s*\/\s*max 0\s+✓/);
    expect(output).toContain("DUPLICATION\n  none");
    expect(output).toContain("ISSUES  0 total");
    expect(output).not.toContain("TOP FILES");
  });

  it("shows failing conditions and treats missing metrics as zero", () => {
    const output = formatReport({
      metrics: [
        { metric: "coverage", value: "55.1" },
        { metric: "vulnerabilities", value: "5" },
      ],
      gateStatus: "ERROR",
    });

    expect(output).toContain("GATE  FAILED");
    expect(output).toMatch(/coverage\s+55\.1%\s*\/\s*min 80%\s+✗/);
    expect(output).toMatch(/vulnerabilities\s+5\s*\/\s*max 0\s+✗/);
    expect(output).toMatch(/bugs\s+0\s*\/\s*max 0\s+✓/);
    expect(output).toMatch(/duplication\s+0\.0%\s*\/\s*max 0%\s+✓/);
  });

  it("lists files carrying duplicated lines", () => {
    const output = formatReport({
      duplicatedFiles: [{ path: "lib/a.ts", density: "12.5", lines: "20" }],
      gateStatus: "OK",
    });

    expect(output).toContain("DUPLICATION\n  lib/a.ts: 12.5% (20 lines)");
  });

  it("groups issues by type, severity and normalized message", () => {
    const issues = [
      {
        type: "CODE_SMELL",
        severity: "MINOR",
        message: "'ArrowRight' is deprecated.",
        component: "personal-website:components/a.tsx",
        line: 3,
      },
      {
        type: "CODE_SMELL",
        severity: "MINOR",
        message: "'Globe' is deprecated.",
        component: "personal-website:components/a.tsx",
        line: 7,
      },
      {
        type: "CODE_SMELL",
        severity: "MINOR",
        message: "'ArrowRight' is deprecated.",
        component: "personal-website:components/b.tsx",
        line: 9,
      },
      {
        type: "CODE_SMELL",
        severity: "MINOR",
        message: "'ArrowRight' is deprecated.",
        component: "personal-website:components/a.tsx",
        line: 3,
      },
      {
        type: "VULNERABILITY",
        severity: "MAJOR",
        message:
          "Make sure that using this pseudorandom number generator is safe here.",
        component: "personal-website:lib/random.ts",
        line: 12,
      },
    ];

    const output = formatReport({
      issues,
      totalIssues: 99,
      gateStatus: "ERROR",
    });

    expect(output).toContain("ISSUES  99 total");
    expect(output).toContain("VULNERABILITIES  1");
    expect(output).toContain("CODE SMELLS  4");
    expect(output).toContain("MAJOR  1");
    expect(output).toContain("MINOR  4");
    expect(output).toContain("'…' is deprecated. (4)");
    expect(output).toContain("components/a.tsx:3,7");
    expect(output).toContain("components/b.tsx:9");
    expect(output).toContain("lib/random.ts:12");
    expect(output).toMatch(/3\s+components\/a\.tsx/);
  });

  it("falls back to defaults for incomplete issues", () => {
    const output = formatReport({
      issues: [{ message: "Plain issue" }],
      totalIssues: 1,
      gateStatus: "OK",
    });

    expect(output).toContain("CODE SMELLS  1");
    expect(output).toContain("MAJOR  1");
    expect(output).toContain("Plain issue");
    expect(output).toContain("unknown:");
  });

  it("uses ANSI colors only when requested", () => {
    const plain = formatReport({ gateStatus: "OK" });
    const colored = formatReport({ gateStatus: "OK" }, { color: true });

    expect(plain).not.toContain("\x1b[");
    expect(colored).toContain("\x1b[1;36mSONARQUBE REPORT\x1b[0m");
    expect(colored).toContain("\x1b[32mPASSED\x1b[0m");
    expect(colored).toContain("\x1b[32m✓\x1b[0m");
  });

  it("colors unknown severities with the fallback color", () => {
    const output = formatReport(
      {
        issues: [{ type: "BUG", severity: "WARNING", message: "Issue" }],
        gateStatus: "ERROR",
      },
      { color: true },
    );

    expect(output).toContain("\x1b[37mWARNING\x1b[0m");
    expect(output).toContain("\x1b[31mFAILED\x1b[0m");
  });
});
