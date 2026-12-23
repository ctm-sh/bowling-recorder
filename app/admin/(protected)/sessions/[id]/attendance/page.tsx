import { notFound } from "next/navigation";
import { attendanceCandidates, getSession, membersInGames } from "@/lib/db/sessions";
import { formatDateLong, formatWon } from "@/lib/format";
import { saveAttendance } from "../../actions";
import { AttendanceForm } from "./AttendanceForm";

export default async function AttendancePage({ params }: PageProps<"/admin/sessions/[id]/attendance">) {
  const { id } = await params;
  const data = await getSession(id);
  if (!data) notFound();

  const [candidates, locked] = await Promise.all([attendanceCandidates(id, data.attendeeIds), membersInGames(id)]);

  return (
    <AttendanceForm
      back={`/admin/sessions/${id}`}
      info={`${formatDateLong(data.session.date)} · 1인 1게임 ${formatWon(data.session.fee_per_game)}`}
      action={saveAttendance.bind(null, id)}
      candidates={candidates}
      initial={data.attendeeIds}
      locked={[...locked]}
    />
  );
}
