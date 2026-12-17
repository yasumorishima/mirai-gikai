"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CONTACT_CATEGORIES,
  CONTACT_LIMITS,
  HONEYPOT_FIELD,
} from "../../shared/contact-categories";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

const labelClass = "block text-sm font-bold text-mirai-text";

export function ContactForm() {
  const [category, setCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [detail, setDetail] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const needsConsent = replyEmail.trim() !== "";
  const missing = [
    category === "" && "お問い合わせの種類",
    subject.trim() === "" && "件名",
    detail.trim() === "" && "内容",
    needsConsent && !consent && "メールアドレスの利用への同意",
  ].filter((x): x is string => typeof x === "string");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
        role="status"
        className="rounded-lg border border-mirai-border bg-white p-6 text-sm leading-relaxed"
      >
        お問い合わせを受け付けました。内容は運営者だけが読みます。
        {replyEmail.trim() !== "" &&
          " 返信が必要な場合は、入力いただいたメールアドレスにご連絡します。"}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="space-y-2">
        <label htmlFor="contact-category" className={labelClass}>
          お問い合わせの種類（必須）
        </label>
        <select
          id="contact-category"
          required
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 w-full rounded-md border border-mirai-border bg-white px-3 text-base"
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
        <label htmlFor="contact-subject" className={labelClass}>
          件名（必須）
        </label>
        <Input
          id="contact-subject"
          className="bg-white"
          required
          maxLength={CONTACT_LIMITS.subject}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-detail" className={labelClass}>
          内容（必須）
        </label>
        <Textarea
          id="contact-detail"
          // 文に合わせて伸びる欄なので、書き始めから数行ぶんの高さを取っておく
          className="min-h-40 bg-white"
          required
          rows={8}
          maxLength={CONTACT_LIMITS.detail}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
        <p className="text-xs text-mirai-text-subtle">
          {detail.length} / {CONTACT_LIMITS.detail} 文字
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-email" className={labelClass}>
          返信先のメールアドレス（返信が必要な場合のみ）
        </label>
        <Input
          id="contact-email"
          className="bg-white"
          type="email"
          autoComplete="email"
          maxLength={CONTACT_LIMITS.email}
          value={replyEmail}
          onChange={(e) => setReplyEmail(e.target.value)}
        />
        {needsConsent && (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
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
        <p role="alert" className="text-sm text-red-700">
          {status.message}
        </p>
      )}

      {missing.length > 0 && (
        <p id="contact-missing" className="text-sm text-mirai-text-subtle">
          送信するには、{missing.join("・")}を入力してください。
        </p>
      )}

      <Button
        type="submit"
        aria-describedby={missing.length > 0 ? "contact-missing" : undefined}
        disabled={status.kind === "sending" || missing.length > 0}
      >
        {status.kind === "sending" ? "送信しています…" : "送信する"}
      </Button>
    </form>
  );
}
