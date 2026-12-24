// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n/context";

const useReducedMotionMock = vi.fn(() => false);

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    useReducedMotion: () => useReducedMotionMock(),
  };
});

import ListeningCard from "@/components/listening/listeningCard";

function renderWithLanguage(ui: ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("ListeningCard", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    useReducedMotionMock.mockReturnValue(false);
    vi.restoreAllMocks();
  });

  it("renders track details, spinning disc icon, vinyl, and profile link", async () => {
    const { container } = renderWithLanguage(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        label="Listening now"
        trackName="Feather"
        artist="Nujabes"
        album="Modal Soul"
        trackUrl="https://www.last.fm/music/Nujabes/_/Feather"
        profileUrl="https://www.last.fm/user/skvggor"
        isPlaying={true}
      />,
    );

    const statusLink = screen.getByRole("link", { name: "Listening now" });
    expect(statusLink.getAttribute("href")).toBe(
      "https://www.last.fm/user/skvggor",
    );
    expect(screen.getByText("Feather")).toBeTruthy();
    expect(screen.getByText("Nujabes")).toBeTruthy();
    expect(screen.getByAltText("Cover art").getAttribute("src")).toContain(
      "feather.jpg",
    );
    expect(container.querySelector(".animate-spin")).toBeTruthy();
    expect(screen.getByTestId("vinyl-disc")).toBeTruthy();
    expect(
      container.querySelector(".listening")?.getAttribute("data-track-key"),
    ).toBe("Feather::Nujabes::https://example.com/feather.jpg");
    expect(screen.queryByTestId("expand-chevron")).toBeNull();

    const player = container.querySelector(".listening") as HTMLElement;
    fireEvent.pointerEnter(player);
    expect(screen.queryByTestId("expand-chevron")).toBeNull();
    fireEvent.pointerLeave(player);

    fireEvent.pointerEnter(screen.getByText("Feather"));
    expect(screen.queryByTestId("expand-chevron")).toBeNull();
    fireEvent.pointerLeave(screen.getByText("Feather"));

    const coverButton = screen.getByRole("button", {
      name: "Track details for Feather by Nujabes",
    });
    fireEvent.pointerEnter(coverButton);
    expect(screen.getByTestId("expand-chevron")).toBeTruthy();

    fireEvent.pointerLeave(coverButton);
    await waitFor(() => {
      expect(screen.queryByTestId("expand-chevron")).toBeNull();
    });

    fireEvent.focus(coverButton);
    expect(screen.getByTestId("expand-chevron")).toBeTruthy();

    fireEvent.blur(coverButton);
    await waitFor(() => {
      expect(screen.queryByTestId("expand-chevron")).toBeNull();
    });
  });

  it("opens and closes the track details popover and returns focus on keyboard/button close", async () => {
    renderWithLanguage(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        coverArtLarge="https://example.com/feather-xl.jpg"
        label="Listening now"
        trackName="Feather"
        artist="Nujabes"
        album="Modal Soul"
        trackUrl="https://www.last.fm/music/Nujabes/_/Feather"
        isPlaying={true}
      />,
    );

    const coverButton = screen.getByRole("button", {
      name: "Track details for Feather by Nujabes",
    });
    expect(coverButton.getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      fireEvent.load(screen.getByAltText("Cover art"));
      await Promise.resolve();
    });

    fireEvent.click(coverButton);
    expect(coverButton.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Modal Soul")).toBeTruthy();

    expect(
      screen.getByRole("link", { name: "Last.fm" }).getAttribute("href"),
    ).toBe("https://www.last.fm/music/Nujabes/_/Feather");
    expect(
      screen.getByRole("link", { name: "Spotify" }).getAttribute("href"),
    ).toContain("open.spotify.com/search/");
    expect(
      screen.getByRole("link", { name: "Tidal" }).getAttribute("href"),
    ).toContain("listen.tidal.com/search?q=");
    expect(
      screen.getByRole("link", { name: "YouTube Music" }).getAttribute("href"),
    ).toContain("music.youtube.com/search?q=");
    expect(screen.queryByRole("link", { name: "Bandcamp" })).toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(coverButton.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(coverButton);

    fireEvent.click(coverButton);
    expect(coverButton.getAttribute("aria-expanded")).toBe("true");
    fireEvent.pointerEnter(coverButton);
    fireEvent.click(
      screen.getByRole("button", { name: "Close track details" }),
    );
    expect(coverButton.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("expand-chevron")).toBeNull();
    expect(document.activeElement).toBe(coverButton);

    fireEvent.click(coverButton);
    fireEvent.pointerDown(document.body);
    expect(coverButton.getAttribute("aria-expanded")).toBe("false");
  });

  it("uses Portuguese aria-labels when pt-BR locale is active", () => {
    localStorage.setItem("language", "pt-BR");

    renderWithLanguage(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        label="Ouvindo agora"
        trackName="Feather"
        artist="Nujabes"
        isPlaying={true}
      />,
    );

    const coverButton = screen.getByRole("button", {
      name: "Detalhes da faixa Feather de Nujabes",
    });
    fireEvent.click(coverButton);

    expect(
      screen.getByRole("button", { name: "Fechar detalhes da faixa" }),
    ).toBeTruthy();
  });

  it("falls back to safe Last.fm artist URL when trackUrl is invalid or missing", () => {
    renderWithLanguage(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        label="Last played"
        trackName="Feather"
        artist="Nujabes"
        trackUrl="javascript:alert(1)"
        profileUrl="http://insecure.example.com"
        isPlaying={false}
      />,
    );

    expect(screen.queryByRole("link", { name: "Last played" })).toBeNull();
    expect(screen.queryByTestId("vinyl-disc")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Track details for Feather by Nujabes",
      }),
    );

    expect(
      screen.getByRole("link", { name: "Last.fm" }).getAttribute("href"),
    ).toBe("https://www.last.fm/music/Nujabes");
  });

  it("updates the track key and displays the new track when props change", () => {
    const { container, rerender } = renderWithLanguage(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        label="Listening now"
        trackName="Feather"
        artist="Nujabes"
        isPlaying={true}
      />,
    );

    rerender(
      <LanguageProvider>
        <ListeningCard
          coverArt="https://example.com/aruarian.jpg"
          label="Last played"
          trackName="Aruarian Dance"
          artist="Nujabes"
          isPlaying={false}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText("Last played")).toBeTruthy();
    expect(screen.getByText("Aruarian Dance")).toBeTruthy();
    expect(
      container.querySelector(".listening")?.getAttribute("data-track-key"),
    ).toBe("Aruarian Dance::Nujabes::https://example.com/aruarian.jpg");
  });

  it("respects reduced motion preferences", () => {
    useReducedMotionMock.mockReturnValue(true);

    const { container } = renderWithLanguage(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        label="Listening now"
        trackName="Feather"
        artist="Nujabes"
        isPlaying={true}
      />,
    );

    expect(screen.getByText("Feather")).toBeTruthy();
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(screen.getByTestId("vinyl-disc")).toBeTruthy();
  });
});
