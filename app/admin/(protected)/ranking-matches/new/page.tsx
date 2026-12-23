import { PageHeader } from "@/components/PageHeader";
import { todayKST } from "@/lib/db/sessions";
import { NewMatchForm } from "./NewMatchForm";

export default function NewRankingMatchPage() {
  return (
    <>
      <PageHeader title="새 랭킹전" back="/admin/ranking-matches" backLabel="랭킹전 목록" />
      <NewMatchForm today={todayKST()} />
    </>
  );
}
