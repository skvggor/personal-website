import PixelText from "@/components/pixel/pixelText";

export default function Loading() {
  return (
    <main
      className="flex min-h-dvh items-center justify-center bg-poster-bg"
      aria-busy="true"
      aria-label="Loading"
    >
      <PixelText
        text="おまかせ"
        pixelSize={4}
        spacing={2}
        className="text-poster-dark/15"
        svgClassName="h-16 sm:h-20 w-auto"
      />
    </main>
  );
}
