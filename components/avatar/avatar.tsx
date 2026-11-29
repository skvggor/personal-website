import Image from "next/image";
import HexagonFrame from "@/components/hexagonFrame/hexagonFrame";

export default function Avatar() {
  return (
    <HexagonFrame className="relative h-[86px] w-[86px] min-[2560px]:h-[4.3vw] min-[2560px]:w-[4.3vw] shrink-0 overflow-hidden">
      <Image
        src="/profile.avif"
        alt="Marcos Lima"
        width={200}
        height={200}
        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
      />
    </HexagonFrame>
  );
}
