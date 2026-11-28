import { readFile } from "node:fs/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAnnouncementBarConfig } from "@/lib/announcement";

vi.mock("node:fs/promises", () => ({ readFile: vi.fn() }));

const mockedReadFile = vi.mocked(readFile);

describe("getAnnouncementBarConfig", () => {
  beforeEach(() => {
    mockedReadFile.mockReset();
  });

  it("parses frontmatter fields", async () => {
    mockedReadFile.mockResolvedValue(`---
enabled: true
text: Hello
translationKey: announcement.hello
link: https://example.com
target: _self
---
`);

    const config = await getAnnouncementBarConfig();

    expect(config).toMatchObject({
      enabled: true,
      text: "Hello",
      translationKey: "announcement.hello",
      link: "https://example.com",
      target: "_self",
      bgColor: "#209ae7",
      textColor: "#ffffff",
    });
  });

  it("strips quotes and parses the enabled flag", async () => {
    mockedReadFile.mockResolvedValue(`---
enabled: false
text: "Quoted text"
link: '/home'
---
`);

    const config = await getAnnouncementBarConfig();

    expect(config.enabled).toBe(false);
    expect(config.text).toBe("Quoted text");
    expect(config.link).toBe("/home");
    expect(config.target).toBe("_blank");
  });

  it("returns a disabled config when frontmatter is absent", async () => {
    mockedReadFile.mockResolvedValue("no frontmatter here");

    await expect(getAnnouncementBarConfig()).resolves.toEqual({
      enabled: false,
      text: "",
      link: "",
    });
  });

  it("returns a disabled config when the file cannot be read", async () => {
    mockedReadFile.mockRejectedValue(new Error("missing file"));

    await expect(getAnnouncementBarConfig()).resolves.toEqual({
      enabled: false,
      text: "",
      link: "",
    });
  });
});
