// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LanguageProvider, useTranslation } from "@/lib/i18n/context";

function createStorageMock(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value),
  };
}

function TranslationProbe() {
  const { locale, setLocale, t } = useTranslation();

  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="label">{t("enter")}</span>
      <span data-testid="missing">{t("does.not.exist")}</span>
      <span data-testid="replaced">
        {t("loading.serviceUnavailable", { serviceName: "Strava" })}
      </span>
      <button
        type="button"
        onClick={() => setLocale("pt-BR")}
      >
        trocar
      </button>
    </div>
  );
}

function renderProvider() {
  return render(
    <LanguageProvider>
      <TranslationProbe />
    </LanguageProvider>,
  );
}

describe("LanguageProvider", () => {
  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      writable: true,
      value: createStorageMock(),
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("defaults to English and translates keys", () => {
    renderProvider();

    expect(screen.getByTestId("locale").textContent).toBe("en");
    expect(screen.getByTestId("label").textContent).toBe("enter");
    expect(screen.getByTestId("missing").textContent).toBe("does.not.exist");
  });

  it("replaces placeholders in messages", () => {
    renderProvider();

    expect(screen.getByTestId("replaced").textContent).toContain("Strava");
  });

  it("changes locale and persists it", () => {
    renderProvider();

    act(() => {
      screen.getByRole("button").click();
    });

    expect(screen.getByTestId("locale").textContent).toBe("pt-BR");
    expect(localStorage.getItem("language")).toBe("pt-BR");
  });

  it("restores a stored locale", () => {
    localStorage.setItem("language", "pt-BR");

    renderProvider();

    expect(screen.getByTestId("locale").textContent).toBe("pt-BR");
  });

  it("detects a Portuguese browser language", () => {
    Object.defineProperty(window.navigator, "language", {
      configurable: true,
      value: "pt-BR",
    });

    renderProvider();

    expect(screen.getByTestId("locale").textContent).toBe("pt-BR");
  });
});
