import { BillPage } from "@/features/bills/server/components/bill-detail/bill-page";

export { generateMetadata } from "../page";

// 「詳しく」の議案ページ。人が開くアドレスは /bills/[id] のままで、proxy.ts がここへ振り分ける
export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <BillPage id={(await params).id} level="hard" />;
}
