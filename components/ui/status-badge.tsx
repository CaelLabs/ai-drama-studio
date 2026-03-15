import { STATUS_BADGE_TONES } from "@/lib/constants";

import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: string }) {
  const tone =
    STATUS_BADGE_TONES[
      status as keyof typeof STATUS_BADGE_TONES
    ] ?? "border-slate-300 bg-slate-100 text-slate-700";

  return <Badge className={tone}>{status}</Badge>;
}
