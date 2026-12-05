// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import OmakaseSeal from "./omakaseSeal";

describe("OmakaseSeal", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders all four omakase characters", () => {
    const { getByText } = render(<OmakaseSeal />);
    for (const ch of ["お", "ま", "か", "せ"]) {
      expect(getByText(ch)).toBeTruthy();
    }
  });
});
