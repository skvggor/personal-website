// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const useReducedMotionMock = vi.fn(() => false);

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    useReducedMotion: () => useReducedMotionMock(),
  };
});

import ListeningCard from "@/components/listening/listeningCard";

describe("ListeningCard", () => {
  afterEach(() => {
    cleanup();
    useReducedMotionMock.mockReturnValue(false);
    vi.restoreAllMocks();
  });

  it("renders track details, spinning disc icon, vinyl, and profile link", () => {
    const { container } = render(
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
  });

  it("opens and closes the track details popover with album and quick links", () => {
    render(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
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
      screen.getByRole("link", { name: "YouTube" }).getAttribute("href"),
    ).toContain("music.youtube.com/search?q=");
    expect(
      screen.getByRole("link", { name: "Bandcamp" }).getAttribute("href"),
    ).toContain("bandcamp.com/search?q=");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(coverButton.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(coverButton);
    expect(coverButton.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(
      screen.getByRole("button", { name: "Close track details" }),
    );
    expect(coverButton.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(coverButton);
    fireEvent.pointerDown(document.body);
    expect(coverButton.getAttribute("aria-expanded")).toBe("false");
  });

  it("falls back to safe Last.fm artist URL when trackUrl is invalid or missing", () => {
    render(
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
    const { container, rerender } = render(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        label="Listening now"
        trackName="Feather"
        artist="Nujabes"
        isPlaying={true}
      />,
    );

    rerender(
      <ListeningCard
        coverArt="https://example.com/aruarian.jpg"
        label="Last played"
        trackName="Aruarian Dance"
        artist="Nujabes"
        isPlaying={false}
      />,
    );

    expect(screen.getByText("Last played")).toBeTruthy();
    expect(screen.getByText("Aruarian Dance")).toBeTruthy();
    expect(
      container.querySelector(".listening")?.getAttribute("data-track-key"),
    ).toBe("Aruarian Dance::Nujabes::https://example.com/aruarian.jpg");
  });

  it("respects reduced motion preferences", () => {
    useReducedMotionMock.mockReturnValue(true);

    const { container } = render(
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
