import { readFile } from "node:fs/promises";
import { join } from "node:path";

export interface AnnouncementBarConfig {
  enabled: boolean;
  text: string;
  translationKey?: string;
  link: string;
  target?: string;
  bgColor?: string;
  textColor?: string;
}

function parseFrontmatter(content: string): AnnouncementBarConfig {
  const frontmatterMatch = /^---\n([\s\S]*?)\n---/.exec(content);

  if (!frontmatterMatch) {
    return {
      enabled: false,
      text: "",
      link: "",
    };
  }

  const frontmatter = frontmatterMatch[1];
  const config: Record<string, string | boolean> = {};

  for (const line of frontmatter.split("\n")) {
    const separatorIndex = line.indexOf(":");

    if (separatorIndex < 1) continue;

    const key = line.slice(0, separatorIndex).trim();
    const rawValue = line.slice(separatorIndex + 1).trim();

    if (rawValue.length === 0) continue;

    const trimmedValue = rawValue.replace(/^["'](.*)["']$/, "$1");

    if (key === "enabled") {
      config[key] = trimmedValue === "true";
    } else {
      config[key] = trimmedValue;
    }
  }

  return {
    enabled: (config.enabled as boolean) ?? false,
    text: (config.text as string) ?? "",
    link: (config.link as string) ?? "",
    translationKey: (config.translationKey as string) ?? undefined,
    target: (config.target as string) ?? "_blank",
    bgColor: (config.bgColor as string) ?? "#209ae7",
    textColor: (config.textColor as string) ?? "#ffffff",
  };
}

export async function getAnnouncementBarConfig(): Promise<AnnouncementBarConfig> {
  try {
    const filePath = join(process.cwd(), "content", "announcement-bar.md");
    const content = await readFile(filePath, "utf-8");

    return parseFrontmatter(content);
  } catch {
    return {
      enabled: false,
      text: "",
      link: "",
    };
  }
}
