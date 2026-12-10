// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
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

  it("renders track details and playing indicators", () => {
    const { container } = render(
      <ListeningCard
        coverArt="https://example.com/feather.jpg"
        label="Listening now"
        trackName="Feather"
        artist="Nujabes"
        isPlaying={true}
      />,
    );

    expect(screen.getByText("Listening now")).toBeTruthy();
    expect(screen.getByText("Feather")).toBeTruthy();
    expect(screen.getByText("Nujabes")).toBeTruthy();
    expect(screen.getByAltText("Cover art").getAttribute("src")).toContain(
      "feather.jpg",
    );
    expect(container.querySelector(".animate-spin")).toBeTruthy();
    expect(
      container.querySelector(".listening")?.getAttribute("data-track-key"),
    ).toBe("Feather::Nujabes::https://example.com/feather.jpg");
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(3);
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

  it("omits decorative motion layers when reduced motion is preferred", () => {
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
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(0);
  });
});
