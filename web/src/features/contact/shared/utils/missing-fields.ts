/** 入れていない欄。id は画面の欄の id（足りない欄へフォーカスを移すのに使う） */
export interface MissingField {
  id: string;
  label: string;
}

export interface ContactInput {
  category: string;
  subject: string;
  detail: string;
  replyEmail: string;
  consent: boolean;
}

export const CONTACT_FIELD_IDS = {
  category: "contact-category",
  subject: "contact-subject",
  detail: "contact-detail",
  consent: "contact-consent",
} as const;

/** 送るのに足りない欄を、画面の上から順に返す */
export function missingContactFields(input: ContactInput): MissingField[] {
  const needsConsent = input.replyEmail.trim() !== "";
  const fields: (MissingField | false)[] = [
    input.category === "" && {
      id: CONTACT_FIELD_IDS.category,
      label: "お問い合わせの種類",
    },
    input.subject.trim() === "" && {
      id: CONTACT_FIELD_IDS.subject,
      label: "件名",
    },
    input.detail.trim() === "" && {
      id: CONTACT_FIELD_IDS.detail,
      label: "内容",
    },
    needsConsent &&
      !input.consent && {
        id: CONTACT_FIELD_IDS.consent,
        label: "メールアドレスの利用への同意",
      },
  ];
  return fields.filter((f): f is MissingField => f !== false);
}
