import Image from "next/image";
import { DifficultySelector } from "@/features/bill-difficulty/client/components/difficulty-selector";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";

export async function DifficultyInfoCard() {
  const level = await getDifficultyLevel();
  return (
    <div
      data-read-aloud-skip
      className="noscript:hidden my-7 flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-mirai-panel bg-white px-4 pt-3 print:hidden md:my-9 md:px-6"
    >
      <div className="flex min-w-0 flex-col pb-3">
        <p className="!mb-1 text-base font-medium !leading-normal text-gray-800">
          説明の詳しさを
          <br className="pc:hidden" />
          いつでも
          {/* 狭い画面では、言葉の途中ではなくここで折る */}
          <wbr />
          切り
          <wbr />
          替えられます
        </p>
        <DifficultySelector
          currentLevel={level}
          labelStyle={{ fontSize: "1rem" }}
        />
      </div>
      <Image
        src="/images/readingbook_woman_green.png"
        alt=""
        width={121}
        height={128}
        className="h-24 w-auto shrink-0 self-end big-text:hidden"
      />
    </div>
  );
}
