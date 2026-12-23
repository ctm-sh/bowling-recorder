"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BottomBar, StepBar } from "@/components/Flow";
import { PageHeader } from "@/components/PageHeader";
import { ScoreGroupHead, ScoreRow, type SaveStatus } from "@/components/ScoreRow";
import { teamName } from "@/components/TeamBadge";
import { Content, Notice, primaryButton, secondaryButton } from "@/components/ui";
import { isCompleteScore, parseScore } from "@/lib/domain/score";
import { saveScore } from "./actions";

export type EntryTeam = {
  teamNo: number;
  /** 받는 순 핸디 (꼭두각시 포함) */
  handicap: number;
  adjusted: boolean;
  /** 꼭두각시 점수. 없으면 null */
  puppet: number | null;
  members: { id: string; name: string; tier: number; handicap: number }[];
};

export function ScoreEntry({
  gameNo,
  sessionId,
  gameId,
  teams,
  initialScores,
  readOnly,
}: {
  gameNo: number;
  sessionId: string;
  gameId: string;
  teams: EntryTeam[];
  initialScores: Record<string, number>;
  readOnly: boolean;
}) {
  const order = teams.flatMap((t) => t.members.map((m) => m.id));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(order.map((id) => [id, initialScores[id] === undefined ? "" : String(initialScores[id])])),
  );
  const [status, setStatus] = useState<Record<string, SaveStatus>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  // 서버에 저장된 값 (같은 값이면 다시 저장하지 않는다)
  const saved = useRef<Record<string, string>>({ ...values });
  const inputs = useRef(new Map<string, HTMLInputElement>());

  function focusNext(id: string) {
    const next = order[order.indexOf(id) + 1];
    if (next) inputs.current.get(next)?.focus();
    else inputs.current.get(id)?.blur();
  }

  async function commit(id: string, value: string) {
    const parsed = parseScore(value);
    if ("error" in parsed) {
      setErrors((e) => ({ ...e, [id]: parsed.error }));
      setStatus((s) => ({ ...s, [id]: "error" }));
      return;
    }
    setErrors((e) => ({ ...e, [id]: "" }));
    const text = value.trim();
    if (saved.current[id] === text) return;

    // 자동 이동 직후 blur로 같은 값이 한 번 더 저장되지 않게 먼저 기록해 둔다
    const previous = saved.current[id];
    saved.current[id] = text;
    setStatus((s) => ({ ...s, [id]: "saving" }));
    try {
      const result = await saveScore(sessionId, gameId, id, parsed.score);
      if (result.error) throw new Error(result.error);
      setStatus((s) => ({ ...s, [id]: "saved" }));
    } catch (e) {
      saved.current[id] = previous;
      setErrors((err) => ({ ...err, [id]: e instanceof Error ? e.message : "저장하지 못했어요." }));
      setStatus((s) => ({ ...s, [id]: "error" }));
    }
  }

  function onChange(id: string, raw: string) {
    const value = raw.replace(/\D/g, "").slice(0, 3);
    setValues((v) => ({ ...v, [id]: value }));
    if (isCompleteScore(value)) {
      void commit(id, value);
      focusNext(id);
    }
  }

  const entered = order.filter((id) => values[id] !== "" && !("error" in parseScore(values[id]))).length;

  const left = order.length - entered;

  return (
    <div>
      <PageHeader
        title={`${gameNo}게임 점수`}
        back={`/admin/sessions/${sessionId}`}
        backLabel="정모"
        steps={<StepBar current="점수" />}
        action={
          <span className="num-small text-muted" aria-live="polite">
            {entered}/{order.length}
          </span>
        }
      />

      <Content gap="gap-10">
        {readOnly && <Notice>마감된 정모 · 보기 전용</Notice>}
        {teams.map((t) => {
          const scores = t.members.map((m) => parseScore(values[m.id])).map((p) => ("score" in p ? p.score : null));
          const sum = scores.reduce<number>((a, s) => a + (s ?? 0), 0);
          return (
            <section key={t.teamNo}>
              <ScoreGroupHead
                teamNo={t.teamNo}
                label={teamName(t.teamNo)}
                note={`팀 핸디 ${t.handicap > 0 ? `+${t.handicap}` : 0} 포함 합계${t.adjusted ? " · 합의 조정" : ""}`}
                total={sum + t.handicap}
              />
              {t.members.map((m) => (
                <ScoreRow
                  key={m.id}
                  id={m.id}
                  name={m.name}
                  handicap={m.handicap}
                  value={values[m.id]}
                  status={status[m.id]}
                  error={errors[m.id]}
                  readOnly={readOnly}
                  inputRef={(el) => {
                    if (el) inputs.current.set(m.id, el);
                    else inputs.current.delete(m.id);
                  }}
                  onChange={(v) => onChange(m.id, v)}
                  onCommit={(v) => void commit(m.id, v)}
                  onEnter={() => focusNext(m.id)}
                />
              ))}
              {t.puppet !== null && (
                <p className="type-support pt-2 text-muted">꼭두각시 {t.puppet}점 · 팀 핸디에 포함</p>
              )}
            </section>
          );
        })}
      </Content>

      <BottomBar>
        {!readOnly && (
          <span className="type-support text-center text-muted">
            {left > 0 ? `입력하면 다음 사람으로 넘어가요 · ${left}명 남음` : "모두 입력했어요"}
          </span>
        )}
        <Link
          href={`/admin/sessions/${sessionId}/games/${gameId}`}
          className={left === 0 ? primaryButton : secondaryButton}
        >
          {left === 0 ? "결과 보기" : "중간 결과 보기"}
        </Link>
      </BottomBar>
    </div>
  );
}
