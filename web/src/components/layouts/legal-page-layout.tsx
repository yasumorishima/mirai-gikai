import type { ReactNode } from "react";
import { Container } from "@/components/layouts/container";
import { Phrased, PhrasedChildren } from "@/lib/phrase/phrased";
import { cn } from "@/lib/utils";

// 文は文節の切れ目でだけ折り返す（「ありま／せん」のように語の途中で切らない）

interface LegalPageLayoutProps {
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}

export function LegalPageLayout({
  title,
  description,
  className,
  children,
}: LegalPageLayoutProps) {
  return (
    <section className={cn("py-12", className)}>
      <Container className="space-y-10">
        <header className="space-y-3 border-b border-slate-200/70 pb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="text-base leading-relaxed text-mirai-text">
              <Phrased text={description} />
            </p>
          ) : null}
        </header>

        <div className="space-y-8 text-mirai-text">{children}</div>
      </Container>
    </section>
  );
}

interface LegalSectionTitleProps {
  children: ReactNode;
  className?: string;
}

export function LegalSectionTitle({
  children,
  className,
}: LegalSectionTitleProps) {
  return (
    <h2
      className={cn(
        "text-lg font-semibold tracking-tight text-slate-900 sm:text-xl",
        className
      )}
    >
      <PhrasedChildren>{children}</PhrasedChildren>
    </h2>
  );
}

interface LegalSubSectionTitleProps {
  children: ReactNode;
  className?: string;
}

export function LegalSubSectionTitle({
  children,
  className,
}: LegalSubSectionTitleProps) {
  return (
    <h3
      className={cn(
        "text-base font-semibold tracking-tight text-slate-800",
        className
      )}
    >
      <PhrasedChildren>{children}</PhrasedChildren>
    </h3>
  );
}

interface LegalParagraphProps {
  children: ReactNode;
  className?: string;
}

export function LegalParagraph({ children, className }: LegalParagraphProps) {
  return (
    // <p> だと、ふりがなが中身を書き換えて、文の中の Link が効かなくなる
    <div
      role="paragraph"
      className={cn(
        "text-sm leading-relaxed text-mirai-text sm:text-base",
        className
      )}
    >
      <PhrasedChildren>{children}</PhrasedChildren>
    </div>
  );
}

type LegalListItem = string | { id: string; content: ReactNode };

interface LegalListProps {
  items: LegalListItem[];
  ordered?: boolean;
  className?: string;
}

export function LegalList({ items, ordered, className }: LegalListProps) {
  const ListTag = ordered ? "ol" : "ul";

  return (
    <ListTag
      className={cn(
        "space-y-1 text-sm leading-relaxed text-mirai-text sm:text-base",
        ordered ? "list-decimal pl-5" : "list-disc pl-5",
        className
      )}
    >
      {items.map((item) => {
        const key = typeof item === "string" ? item : item.id;
        const content = typeof item === "string" ? item : item.content;

        return (
          <li key={key}>
            <PhrasedChildren>{content}</PhrasedChildren>
          </li>
        );
      })}
    </ListTag>
  );
}
