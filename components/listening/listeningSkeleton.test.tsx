// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ListeningSkeleton from "@/components/listening/listeningSkeleton";
import { LanguageProvider } from "@/lib/i18n/context";

describe("ListeningSkeleton", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("renders an accessible skeleton matching the ListeningCard footprint", () => {
    render(
      <LanguageProvider>
        <ListeningSkeleton />
      </LanguageProvider>,
    );

    const skeleton = screen.getByTestId("listening-skeleton");
    expect(screen.getByRole("status")).toBe(skeleton);
    expect(skeleton.getAttribute("aria-busy")).toBe("true");
    expect(skeleton.getAttribute("aria-label")).toBe(
      "Loading listening status",
    );
  });

  it("uses Portuguese aria-label when pt-BR locale is active", () => {
    localStorage.setItem("language", "pt-BR");

    render(
      <LanguageProvider>
        <ListeningSkeleton />
      </LanguageProvider>,
    );

    expect(
      screen.getByTestId("listening-skeleton").getAttribute("aria-label"),
    ).toBe("Carregando o que estou ouvindo");
  });
});
