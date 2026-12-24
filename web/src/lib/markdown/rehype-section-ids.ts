import type { Root } from "hast";
import { billSectionId } from "@/features/bills/shared/utils/bill-sections";

/** 本文の h2 に、目次（bill-contents-nav.tsx）から移るための id を順に付ける */
export function rehypeSectionIds() {
  return (tree: Root) => {
    let n = 0;
    for (const child of tree.children) {
      if (child.type !== "element" || child.tagName !== "h2") continue;
      n += 1;
      child.properties = { ...child.properties, id: billSectionId(n) };
    }
  };
}
