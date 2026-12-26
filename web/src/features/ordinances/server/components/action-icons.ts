import {
  FilePenLine,
  FilePlus2,
  FileX2,
  type LucideIcon,
  RefreshCw,
} from "lucide-react";
import type { OrdinanceAction } from "@/features/bills/shared/utils/ordinance-history";

export const ACTION_ICONS: Record<OrdinanceAction, LucideIcon> = {
  つくる: FilePlus2,
  特例をつくる: FilePlus2,
  全部を作り直す: RefreshCw,
  なくす: FileX2,
  変える: FilePenLine,
};
