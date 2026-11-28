import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

vi.mock("next/server", () => ({
  NextResponse: { next: vi.fn(() => "next-response") },
}));

function requestWith(
  headers: Record<string, string>,
  method = "GET",
): NextRequest {
  return {
    headers: new Headers(headers),
    method,
    url: "https://skvggor.dev/home",
  } as NextRequest;
}

describe("proxy", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs the Cloudflare IP as the original client", () => {
    const request = requestWith({
      "cf-connecting-ip": "203.0.113.10",
      "x-forwarded-for": "198.51.100.4, 10.0.0.1",
      referer: "https://example.com",
      "user-agent": "test-agent",
    });

    expect(proxy(request)).toBe("next-response");
    expect(console.log).toHaveBeenCalledWith(
      "[PROXY]",
      expect.stringContaining('"GET https://skvggor.dev/home HTTP/1.1"'),
    );
    expect(process.stdout.write).toHaveBeenCalledWith(
      expect.stringContaining("203.0.113.10 - - ["),
    );
    expect(process.stdout.write).toHaveBeenCalledWith(
      expect.stringContaining(
        '"https://example.com" "test-agent" "198.51.100.4"',
      ),
    );
  });

  it("falls back to placeholders when headers are absent", () => {
    proxy(requestWith({}));

    expect(process.stdout.write).toHaveBeenCalledWith(
      expect.stringContaining("[PROXY] - - - ["),
    );
    expect(NextResponse.next).toHaveBeenCalledOnce();
  });
});
