// 팀은 색이 아니라 A/B/C 글자 배지로 구분한다. 1등 팀만 검정으로 채운다.

export function teamLetter(teamNo: number) {
  return String.fromCharCode(64 + teamNo);
}

export function teamName(teamNo: number) {
  return `${teamLetter(teamNo)}팀`;
}

export function TeamBadge({ teamNo, winner }: { teamNo: number; winner?: boolean }) {
  return (
    <span
      aria-hidden
      className={`num-small inline-flex size-7 shrink-0 items-center justify-center rounded-inner ${
        winner ? "bg-accent text-white" : "bg-fill"
      }`}
    >
      {teamLetter(teamNo)}
    </span>
  );
}
