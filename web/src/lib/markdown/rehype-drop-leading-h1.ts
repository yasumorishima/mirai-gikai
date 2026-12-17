import type { Root } from "hast";

/**
 * 本文の先頭の大見出し（h1）を外し、ほかの h1 は h2 に下げる rehype プラグイン。
 * 要約の本文は 1 行目が題名と同じ「# 」の見出しで、題名はページの上で h1 として
 * 出しているため、本文にも h1 があると題名が 2 回出て、画面読み上げで
 * 見出しをたどる人には大見出しが 2 つあるページになる。
 */
export function rehypeDropLeadingH1() {
  return (tree: Root) => {
    const first = tree.children.findIndex((child) => child.type === "element");
    const firstChild = tree.children[first];
    if (firstChild?.type === "element" && firstChild.tagName === "h1") {
      tree.children.splice(first, 1);
    }
    for (const child of tree.children) {
      if (child.type === "element" && child.tagName === "h1") {
        child.tagName = "h2";
      }
    }
  };
}
