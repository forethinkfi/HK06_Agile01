import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * 두더지 캐릭터 (Figma Section 5 1861:19477 시트에서 포즈별로 잘라 public/mole 에 둔 그림).
 * 꾸밈 그림이라 스크린 리더는 읽지 않는다. 크기는 Figma 화면에 놓인 크기 그대로 넘긴다.
 */
export type MolePose = "magnifier" | "wave" | "peek" | "question" | "camera" | "glasses" | "idea" | "apple" | "news";

/** 잘라 둔 그림의 가로·세로 비율 (public/mole/*.webp) */
const RATIO: Record<MolePose, number> = {
  magnifier: 240 / 232,
  wave: 220 / 240,
  peek: 194 / 240,
  question: 240 / 226,
  camera: 228 / 240,
  glasses: 234 / 240,
  idea: 1,
  apple: 179 / 240,
  news: 240 / 226,
};

export function Mole({ pose, height, className }: { pose: MolePose; height: number; className?: string }) {
  return (
    <Image
      src={`/mole/${pose}.webp`}
      alt=""
      aria-hidden
      width={Math.round(height * RATIO[pose])}
      height={height}
      className={cn("pointer-events-none select-none", className)}
    />
  );
}
