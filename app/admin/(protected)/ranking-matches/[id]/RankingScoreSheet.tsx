"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BottomBar } from "@/components/Flow";
import { PageHeader } from "@/components/PageHeader";
import { ScoreGroupHead, ScoreRow, type SaveStatus } from "@/components/ScoreRow";
import { Content, Notice, primaryButton, secondaryButton } from "@/components/ui";
import { isCompleteScore, parseScore } from "@/lib/domain/score";

export type SheetGroup = {
  key: string;
  /** 팀전이면 배지에 쓸 팀 번호 */
  teamNo: number | null;
  /** null이면 합계 머리글을 숨긴다 (마스터즈) */
  label: string | null;
  /** 게임마다 더하는 꼭두각시 점수 */
  fill: number | null;
  people: { id: string; name: string; handicap: number }[];
};

/** 3게임·마스터즈 공용 점수 입력. 입력하면 바로 저장하고 다음 사람으로 넘어간다. */
export function RankingScoreSheet({
  title,
  sub,
  back,
  groups,
  initialScores,
  readOnly,
  notice,
  save,
  nextHref,
  nextLabel,
}: {
  title: string;
  sub?: string;
  back: string;
  groups: SheetGroup[];
  initialScores: Record<string, number>;
  readOnly: boolean;
  notice?: string;
  save: (entryId: string, score: number | null) => Promise<{ error?: string }>;
  nextHref: string;
  nextLabel: string;
}) {
  const order = groups.flatMap((g) => g.people.map((p) => p.id));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(order.map((id) => [id, initialScores[id] === undefined ? "" : String(initialScores[id])])),
  );
  const [status, setStatus] = useState<Record<string, SaveStatus>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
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

    const previous = saved.current[id];
    saved.current[id] = text;
    setStatus((s) => ({ ...s, [id]: "saving" }));
    try {
      const result = await save(id, parsed.score);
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

  const scoreOf = (id: string) => {
    const parsed = parseScore(values[id]);
    return "score" in parsed ? parsed.score : null;
  };
  const entered = order.filter((id) => values[id] !== "" && scoreOf(id) !== null).length;
  const left = order.length - entered;

  return (
    <div>
      <PageHeader
        title={title}
        sub={sub}
        back={back}
        backLabel="랭킹전"
        action={
          <span className="num-small text-muted" aria-live="polite">
            {entered}/{order.length}
          </span>
        }
      />

      <Content gap="gap-10">
        {readOnly && <Notice>마감된 랭킹전 · 보기 전용</Notice>}
        {notice && <Notice>{notice}</Notice>}
        {groups.map((g) => {
          const sum = g.people.reduce((a, p) => {
            const score = scoreOf(p.id);
            return score === null ? a : a + score + p.handicap;
          }, 0);
          return (
            <section key={g.key}>
              {g.label && (
                <ScoreGroupHead
                  teamNo={g.teamNo}
                  label={g.label}
                  note="점수 + 핸디 합계"
                  total={sum + (g.fill ?? 0)}
                />
              )}
              {g.people.map((m) => (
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
              {g.fill !== null && <p className="type-support pt-2 text-muted">꼭두각시 {g.fill}점 · 합계에 포함</p>}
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
        <Link href={left === 0 ? nextHref : back} className={left === 0 ? primaryButton : secondaryButton}>
          {left === 0 ? nextLabel : "랭킹전으로 돌아가기"}
        </Link>
      </BottomBar>
    </div>
  );
}
