import { Badge } from "@/components/ui/badge";
import type { BillStatusEnum } from "../../../shared/types";

interface BillStatusBadgeProps {
  status: BillStatusEnum;
  className?: string;
  /** 結果の言葉を差し替えるとき（撤回・不採択など・getResultLabel） */
  resultLabel?: string | null;
}

function getCardStatusLabel(status: BillStatusEnum): string {
  switch (status) {
    case "submitted":
      // 採決しない報告や、議決から市が結果を載せるまでの間にも合う言葉にする
      return "結果待ち";
    case "in_committee":
      return "委員会審査中";
    case "plenary_session":
      return "本会議採決中";
    case "approved":
      return "可決";
    case "rejected":
      return "否決";
    case "adopted":
      return "採択";
    case "partially_adopted":
      return "趣旨採択";
    case "reported":
      return "了承";
    default:
      return "議案上程前";
  }
}

export function BillStatusBadge({
  status,
  className,
  resultLabel,
}: BillStatusBadgeProps) {
  const getStatusVariant = (s: BillStatusEnum) => {
    switch (s) {
      case "submitted":
      case "in_committee":
      case "plenary_session":
        return "light";
      case "approved":
      case "adopted":
      case "partially_adopted":
      case "reported":
        return "default";
      case "rejected":
        return "dark";
      default:
        return "muted";
    }
  };

  return (
    <Badge variant={getStatusVariant(status)} className={className}>
      {resultLabel ?? getCardStatusLabel(status)}
    </Badge>
  );
}
