import { NotFoundNotice } from "@/components/notice/not-found-notice";

export { metadata } from "../not-found";

// 議案ページなどで notFound() になったときも、ヘッダー付きで同じ案内を出す（main はレイアウトにある）
export default function NotFound() {
  return <NotFoundNotice />;
}
