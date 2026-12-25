/** 自分の区（お使いのブラウザの中にだけ残す） */
export const MY_WARD_KEY = "my-ward";

/** 残した値を読む。いまの区の名前でなければ、無いものとして扱う */
export const parseMyWard = (
  raw: string | null,
  wards: readonly string[]
): string | undefined => wards.find((ward) => ward === raw);
