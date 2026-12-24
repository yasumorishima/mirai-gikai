import {
  Children,
  cloneElement,
  type ElementType,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { jsx } from "react/jsx-runtime";

/**
 * 本文のいちばん外側の要素の key に印を付け、印が変わったら作り直させる。
 *
 * ふりがなが付いた文字は React が書き換えられない（ページが落ちるか、前の文が残る）ので、
 * 文が変わるときは要素ごと作り直す。ただし `keep` の部品（本文の中の「詳しく」の
 * スイッチ）は残す。作り直すと、押した人の居場所・知らせ・画面の位置が失われるため。
 */
export function remountChildren(
  content: ReactElement,
  mark: string,
  keep: ElementType
): ReactElement {
  const { children } = content.props as { children?: ReactNode };
  return jsx(Fragment, {
    children: Children.toArray(children).map((child) =>
      isValidElement(child) && child.type !== keep
        ? cloneElement(child, { key: `${mark}${child.key}` })
        : child
    ),
  });
}
