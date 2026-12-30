import NextForm, { type FormProps } from "next/form";

/**
 * 打った言葉で移る <form>。next/form の代わりに使う。
 * 行き先を読みに行くのは送ったあと（理由は components/link.tsx と同じ）
 */
export default function Form<T extends string>(
  props: Omit<FormProps<T>, "prefetch">
) {
  return <NextForm {...(props as FormProps<T>)} prefetch={false} />;
}
