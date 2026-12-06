import PixelText from "@/components/pixel/pixelText";

export default function OmakaseSeal() {
  const characters = ["お", "ま", "か", "せ"];

  return (
    <div
      className="pointer-events-none fixed right-[6vw] min-[2560px]:right-[8vw] top-0 z-0 flex h-screen items-center animate-breathe"
      aria-hidden="true"
    >
      <div className="flex flex-col items-center gap-0">
        {characters.map((character, index) => (
          <span
            key={character}
            className="block leading-none text-poster-dark/10 animate-fade-in-up"
            style={{
              animationDelay: `${0.8 + index * 0.15}s`,
            }}
          >
            <PixelText
              text={character}
              pixelSize={8}
              svgClassName="h-[clamp(4.5rem,12vw,14rem)] w-auto"
            />
          </span>
        ))}
      </div>
    </div>
  );
}
