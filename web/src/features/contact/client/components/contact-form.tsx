"use client";

import {
  type FormEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NEEDS_SCRIPT_ATTR } from "@/lib/early-press/early-press";
import {
  CONTACT_CATEGORIES,
  CONTACT_LIMITS,
  HONEYPOT_FIELD,
} from "../../shared/contact-categories";
import type { ContactInitial } from "../../shared/utils/bill-contact";
import {
  CONTACT_FIELD_IDS,
  missingContactFields,
} from "../../shared/utils/missing-fields";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

const EMAIL_ID = "contact-email";

const labelClass = "block text-sm font-bold text-mirai-text";

export function ContactForm({
  initial,
}: {
  /** 議案ページから来たときに、初めから入れておく種類と件名 */
  initial?: ContactInitial | null;
}) {
  const [category, setCategory] = useState<string>(initial?.category ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [detail, setDetail] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // 一度「送信する」を押したか（押した後だけ、足りない欄を赤で知らせる）
  const [triedSubmit, setTriedSubmit] = useState(false);
  // 足りない欄にもうフォーカスがあって移れないとき、読み上げで知らせ直すための番号
  const [repeatNotice, setRepeatNotice] = useState(0);
  const sentRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const needsConsent = replyEmail.trim() !== "";
  const missing = missingContactFields({
    category,
    subject,
    detail,
    replyEmail,
    consent,
  });
  const missingIds = new Set(missing.map((f) => f.id));
  const missingIdsKey = missing.map((f) => f.id).join(" ");
  const showMissing = triedSubmit && missing.length > 0;
  /** 押した後に足りない欄へ、足りないことと案内の文を結び付ける */
  const invalidProps = (id: string) =>
    showMissing && missingIds.has(id)
      ? { "aria-invalid": true, "aria-describedby": "contact-missing" }
      : {};

  // 受け付けたら、その知らせにフォーカスを移す（画面読み上げで読まれ、どこにいるか分かるように）
  useEffect(() => {
    if (status.kind === "sent") sentRef.current?.focus();
  }, [status.kind]);

  // スクリプトが届く前に書かれた文や、読み直したときにブラウザが戻した文を引き継ぐ
  // （しないと、欄には文があるのに「0 文字」「入力してください」になる）
  useLayoutEffect(() => {
    const form = formRef.current;
    if (!form) return;
    window.__restoreTyped?.();
    const written = (id: string) =>
      form.querySelector<HTMLInputElement>(`#${id}`)?.value;
    setCategory((v) => written(CONTACT_FIELD_IDS.category) || v);
    setSubject((v) => written(CONTACT_FIELD_IDS.subject) ?? v);
    setDetail((v) => written(CONTACT_FIELD_IDS.detail) ?? v);
    setReplyEmail((v) => written(EMAIL_ID) ?? v);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.kind === "sending") return;
    // ボタンは押せるままにして（押せないとキーボードで止まれず、案内も読まれない）、
    // 足りなければ送らずに最初の足りない欄へ移る
    if (missing.length > 0) {
      setTriedSubmit(true);
      // 前に送れなかった知らせは消す（足りない欄の案内だけにする）
      if (status.kind === "error") setStatus({ kind: "idle" });
      const target = document.getElementById(missing[0].id);
      if (target && target === document.activeElement) {
        setRepeatNotice((n) => n + 1);
      } else {
        target?.focus();
      }
      return;
    }
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          subject,
          detail,
          replyEmail,
          consent,
          [HONEYPOT_FIELD]: honeypot,
        }),
      });
      if (res.ok) {
        setStatus({ kind: "sent" });
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setStatus({
        kind: "error",
        message:
          data?.error ??
          "送信に失敗しました。しばらく時間をおいてからお試しください。",
      });
    } catch {
      setStatus({
        kind: "error",
        message: "送信に失敗しました。通信状況を確かめてからお試しください。",
      });
    }
  }

  if (status.kind === "sent") {
    return (
      <div
        ref={sentRef}
        role="status"
        tabIndex={-1}
        className="outline-none rounded-lg border border-mirai-border bg-white p-6 text-sm leading-relaxed"
      >
        お問い合わせを受け付けました。内容は運営者だけが読みます。
        {replyEmail.trim() !== "" &&
          " 返信が必要な場合は、入力いただいたメールアドレスにご連絡します。"}
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      {...{ [NEEDS_SCRIPT_ATTR]: "" }}
      className="group space-y-6 noscript:hidden"
      noValidate
    >
      <div className="space-y-2">
        <label htmlFor={CONTACT_FIELD_IDS.category} className={labelClass}>
          お問い合わせの種類（必須）
        </label>
        <select
          id={CONTACT_FIELD_IDS.category}
          required
          {...invalidProps(CONTACT_FIELD_IDS.category)}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-12 big-text:h-[3rem] w-full rounded-md border border-input bg-white px-3 text-base"
        >
          <option value="" disabled>
            選んでください
          </option>
          {CONTACT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor={CONTACT_FIELD_IDS.subject} className={labelClass}>
          件名（必須）
        </label>
        <Input
          id={CONTACT_FIELD_IDS.subject}
          className="h-12 big-text:h-[3rem] bg-white"
          required
          {...invalidProps(CONTACT_FIELD_IDS.subject)}
          maxLength={CONTACT_LIMITS.subject}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor={CONTACT_FIELD_IDS.detail} className={labelClass}>
          内容（必須）
        </label>
        <Textarea
          id={CONTACT_FIELD_IDS.detail}
          // 文に合わせて伸びる欄なので、書き始めから数行ぶんの高さを取っておく
          className="min-h-40 bg-white"
          required
          {...invalidProps(CONTACT_FIELD_IDS.detail)}
          rows={8}
          maxLength={CONTACT_LIMITS.detail}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
        {/* 打つたびに変わるので、ふりがなの対象にならない div にする */}
        <div className="text-xs text-mirai-text-subtle">
          {`${detail.length} / ${CONTACT_LIMITS.detail} 文字`}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={EMAIL_ID} className={labelClass}>
          返信先のメールアドレス（返信が必要な場合のみ）
        </label>
        <Input
          id={EMAIL_ID}
          className="h-12 big-text:h-[3rem] bg-white"
          type="email"
          autoComplete="email"
          maxLength={CONTACT_LIMITS.email}
          value={replyEmail}
          onChange={(e) => setReplyEmail(e.target.value)}
        />
        {needsConsent && (
          <label className="flex items-start gap-2 text-sm">
            <input
              id={CONTACT_FIELD_IDS.consent}
              type="checkbox"
              {...invalidProps(CONTACT_FIELD_IDS.consent)}
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1"
            />
            <span>
              返信のためにこのメールアドレスを使うことに同意します（ほかの目的には使いません）。
            </span>
          </label>
        )}
      </div>

      {/* 人には見えない隠し欄。機械が自動で埋めた送信を見分けるために使う */}
      <div
        aria-hidden="true"
        className="absolute -left-[10000px] h-px w-px overflow-hidden"
      >
        <label htmlFor="contact-hp">この欄は空のままにしてください</label>
        <input
          id="contact-hp"
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {status.kind === "error" && (
        <p role="alert" className="text-sm text-mirai-error">
          {status.message}
        </p>
      )}

      {repeatNotice > 0 && showMissing && (
        // 同じ欄にいたまま押したときは、フォーカスが動かず読まれないので、ここで読み上げる
        // （div なのは、ふりがなの対象から外すため）
        <div key={repeatNotice} role="alert" className="sr-only">
          {`${missing.map((f) => f.label).join("・")}を入力してください。`}
        </div>
      )}

      {missing.length > 0 && (
        <p
          // 前の文に付けたふりがなが遅れて届き、新しい文を上書きしないように作り直す
          key={missingIdsKey}
          id="contact-missing"
          // 押した後は赤く太く。読み上げでは、移った先の欄の説明としてこの文が読まれる
          className={`text-sm group-has-[[data-early-press]]:hidden ${showMissing ? "font-bold text-mirai-error" : "text-mirai-text-subtle"}`}
        >
          {/* 1 つの文字列にする（分けると、ふりがなが付いたあと React が書き換えられない） */}
          {`送信するには、${missing.map((f) => f.label).join("・")}を入力してください。`}
        </p>
      )}

      {/* ページのスクリプトが届く前に「送信する」を押したときだけ、CSS で出る（書き直すと送信は取り消し） */}
      <div
        role="status"
        className="hidden text-sm font-bold group-has-[[data-early-press]]:block"
      >
        準備ができしだい送ります。電波が弱いと、少し時間がかかります。
      </div>

      <Button
        type="submit"
        aria-describedby={missing.length > 0 ? "contact-missing" : undefined}
        // 送っている間だけ押せなくする（足りないときは押して案内を出す）
        aria-disabled={status.kind === "sending"}
      >
        {status.kind === "sending" ? "送信しています…" : "送信する"}
      </Button>
    </form>
  );
}
