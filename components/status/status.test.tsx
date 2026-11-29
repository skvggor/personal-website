// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Status from "@/components/status/status";
import type { IStatusComponentProps } from "@/components/status/status.d";
import { LanguageProvider } from "@/lib/i18n/context";

function renderStatus(dataFromAPI: IStatusComponentProps["dataFromAPI"]) {
  return render(
    <LanguageProvider>
      <Status dataFromAPI={dataFromAPI} />
    </LanguageProvider>,
  );
}

describe("Status", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows a known status", () => {
    const { container } = renderStatus({ time: "10:00", status: "work" });

    expect(container.textContent).toContain("10:00");
    expect(container.textContent).toContain("UTC-03");
  });

  it("falls back to Loading for an unknown status", () => {
    const { container } = renderStatus({ time: "10:00", status: "unknown" });

    expect(container.querySelector(".loading")).not.toBeNull();
  });
});
