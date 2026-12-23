"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import Link from "next/link";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { BottomBar, StepBar } from "@/components/Flow";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { TeamBadge, teamLetter, teamName } from "@/components/TeamBadge";
import { tierLabel } from "@/components/TierBadge";
import {
  chip,
  Content,
  Field,
  List,
  Notice,
  numberInput,
  primaryButton,
  SearchField,
  secondaryButton,
  SectionTitle,
  Segmented,
  textInput,
  textLink,
} from "@/components/ui";
import {
  assignGroupsInOrder,
  assignRandom,
  defaultFillScores,
  defaultTeamCount,
  effectiveTier,
  formations,
  lineupError,
  matchupHandicaps,
  netTeamHandicaps,
  sortByAvg,
  teamHandicaps,
} from "@/lib/domain/teams";
import type { HandicapTable, Player, Slot } from "@/lib/domain/types";
import { matchesName } from "@/lib/name-search";
import { createGame, type GamePayload } from "../actions";

export type BuilderPerson = { id: string; name: string; tier: number | null; avg: number | null };

/** 서버에서 만든 첫 라인업 (랜덤 첫 배정 또는 "팀 그대로" 복사). 랜덤을 서버에서 정해야 hydration이 어긋나지 않는다. */
export type BuilderInitial = {
  mode: "random" | "manual";
  slots: Slot[];
  /** 팀별 합의 조정한 순 핸디 */
  overrides: Record<number, number>;
  /** 사람별 합의 조정한 개인 핸디 */
  memberHandicaps: Record<string, number>;
  /** 팀별 합의 조정한 꼭두각시 점수 */
  fills: Record<number, number>;
  /** "팀 그대로"로 불러온 원본 게임 번호 */
  sourceGameNo?: number;
};

/** 팀별 합의 조정한 순 핸디 (입력 중인 문자열). 없으면 기본값을 쓴다. */
type Overrides = Record<number, string>;

function toStrings<K extends string | number>(values: Record<K, number>): Record<K, string> {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v)])) as Record<K, string>;
}

/** 개인 핸디·꼭두각시 점수 입력값. 0~300 정수가 아니면 null */
function parseScore(value: string | undefined) {
  if (value === undefined || value.trim() === "") return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 300 ? n : null;
}

const PUPPET = "꼭두각시";

/** 라인업의 묶음 순서대로 세운 줄 (직접 구성에서 팀 안 순번 = 상대방 순번) */
function orderFrom(slots: Slot[], everyone: Player[]) {
  const ids = [...slots].sort((a, b) => a.groupNo - b.groupNo || a.teamNo - b.teamNo).map((s) => s.memberId);
  const placed = new Set(ids);
  return [...ids, ...sortByAvg(everyone.filter((p) => !placed.has(p.id))).map((p) => p.id)];
}

export function TeamBuilder({
  gameNo,
  sessionId,
  handicapTable,
  initial,
  previousGameId,
  people: attendees,
  addable,
}: {
  gameNo: number;
  sessionId: string;
  /** "이전 팀 그대로"로 불러올 직전 게임 */
  previousGameId?: string;
  people: BuilderPerson[];
  /** 아직 참석자가 아니어서 이 화면에서 추가할 수 있는 회원 */
  addable: BuilderPerson[];
  handicapTable: HandicapTable;
  initial: BuilderInitial;
}) {
  // 이 화면에서 추가한 사람은 게임을 확정할 때 참석자로 저장된다
  const [added, setAdded] = useState<BuilderPerson[]>([]);
  const [addQuery, setAddQuery] = useState("");
  const people = useMemo(() => [...attendees, ...added], [attendees, added]);
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const allPlayers: Player[] = useMemo(
    () => people.map((p) => ({ id: p.id, tier: effectiveTier(p.tier), avg: p.avg })),
    [people],
  );

  // "팀 그대로"로 불러온 사람 중 지금 참석자가 아닌 사람은 뺀다
  const [initialSlots] = useState(() => initial.slots.filter((s) => byId.has(s.memberId)));
  const [excluded, setExcluded] = useState<Set<string>>(() => {
    const inGame = new Set(initialSlots.map((s) => s.memberId));
    return new Set(people.filter((p) => !inGame.has(p.id)).map((p) => p.id));
  });
  const participants = allPlayers.filter((p) => !excluded.has(p.id));

  const [teamCount, setTeamCount] = useState(() => Math.max(2, ...initialSlots.map((s) => s.teamNo)));
  const [mode, setMode] = useState<"random" | "manual">(initial.mode);
  const [slots, setSlots] = useState<Slot[]>(initialSlots);
  const [manual, setManual] = useState<Record<string, number>>(() =>
    Object.fromEntries(initialSlots.map((s) => [s.memberId, s.teamNo])),
  );
  // 직접 구성의 세운 순서. 팀 안에서 같은 순번끼리 상대방이 된다.
  const [order, setOrder] = useState<string[]>(() => orderFrom(initialSlots, allPlayers));
  const [overrides, setOverrides] = useState<Overrides>(() => toStrings(initial.overrides));
  // 합의로 바꾼 개인 핸디·꼭두각시 점수 (입력 중인 문자열). 없으면 기본값을 쓴다.
  const [memberEdits, setMemberEdits] = useState<Record<string, string>>(() => toStrings(initial.memberHandicaps));
  const [fillEdits, setFillEdits] = useState<Record<number, string>>(() => toStrings(initial.fills));
  const [editHandicaps, setEditHandicaps] = useState(false);
  const [copiedFrom, setCopiedFrom] = useState(initial.sourceGameNo);
  const [dragging, setDragging] = useState<string | null>(null);
  const [editPeople, setEditPeople] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // 라인업이 바뀌면 합의값은 초기화한다 (기본값이 달라지므로)
  function lineupChanged() {
    setOverrides({});
    setMemberEdits({});
    setFillEdits({});
    setCopiedFrom(undefined);
    setError(undefined);
  }

  function reshuffle(list = participants, count = teamCount) {
    setSlots(assignRandom(list, count));
    lineupChanged();
  }

  function toggleParticipant(id: string) {
    const next = new Set(excluded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const list = allPlayers.filter((p) => !next.has(p.id));
    if (list.length < 2) return;
    const count = Math.min(teamCount, list.length);
    setExcluded(next);
    setTeamCount(count);
    if (mode === "random") reshuffle(list, count);
    else {
      setManual((prev) => Object.fromEntries(Object.entries(prev).filter(([m]) => !next.has(m))));
      lineupChanged();
    }
  }

  function addParticipant(person: BuilderPerson) {
    setAdded((prev) => [...prev, person]);
    setAddQuery("");
    setOrder((prev) => [...prev, person.id]);
    if (mode === "random") {
      reshuffle([...participants, { id: person.id, tier: effectiveTier(person.tier), avg: person.avg }], teamCount);
    } else lineupChanged();
  }

  function changeTeamCount(count: number) {
    setTeamCount(count);
    if (mode === "random") reshuffle(participants, count);
    else {
      setManual((prev) => Object.fromEntries(Object.entries(prev).filter(([, t]) => t <= count)));
      lineupChanged();
    }
  }

  function changeMode(next: "random" | "manual") {
    if (next === mode) return;
    setMode(next);
    if (next === "manual") {
      // 지금 보이는 상대방 그대로 직접 구성으로 넘어간다
      setManual(Object.fromEntries(slots.map((s) => [s.memberId, s.teamNo])));
      setOrder(orderFrom(slots, allPlayers));
    } else reshuffle();
  }

  // 휴대폰은 꾹 눌렀다가 끌고(스크롤과 구분), 마우스는 조금 움직이면 바로 끈다
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  function onDragStart(e: DragStartEvent) {
    setDragging(String(e.active.id));
    navigator.vibrate?.(10);
  }

  // 사람 위에 놓으면 둘의 자리를 맞바꾸고(같은 팀이면 순번 = 상대방이 바뀐다), 직접 구성에서는 팀 카드에 놓으면 그 팀으로 옮긴다
  function onDragEnd(e: DragEndEvent) {
    setDragging(null);
    const id = String(e.active.id);
    const over = e.over ? String(e.over.id) : null;
    if (!over) return;
    if (over.startsWith("m:")) swapMembers(id, over.slice(2));
    else if (over.startsWith("t:") && mode === "manual") {
      const teamNo = Number(over.slice(2).split(":")[0]);
      if (manual[id] !== teamNo) assignManual(id, teamNo);
    }
  }

  function swapMembers(aId: string, bId: string) {
    if (aId === bId) return;
    if (mode === "manual") {
      const [ta, tb] = [manual[aId], manual[bId]];
      if (!ta || !tb) return;
      setManual((prev) => ({ ...prev, [aId]: tb, [bId]: ta }));
      setOrder((prev) => prev.map((id) => (id === aId ? bId : id === bId ? aId : id)));
      return lineupChanged();
    }
    const a = slots.find((s) => s.memberId === aId)!;
    const b = slots.find((s) => s.memberId === bId)!;
    setSlots(
      slots.map((s) =>
        s.memberId === a.memberId
          ? { ...s, teamNo: b.teamNo, groupNo: b.groupNo }
          : s.memberId === b.memberId
            ? { ...s, teamNo: a.teamNo, groupNo: a.groupNo }
            : s,
      ),
    );
    lineupChanged();
  }

  function assignManual(id: string, teamNo: number) {
    setManual((prev) => ({ ...prev, [id]: teamNo }));
    lineupChanged();
  }

  // 직접 구성: 팀마다 세운 순서대로
  const position = new Map(order.map((id, i) => [id, i]));
  const manualTeam = (teamNo: number) =>
    participants
      .filter((p) => manual[p.id] === teamNo)
      .map((p) => p.id)
      .sort((a, b) => position.get(a)! - position.get(b)!);

  // 확정에 쓸 최종 라인업 (직접 구성은 모두 배정돼야 만들어진다)
  const unassigned = participants.filter((p) => !manual[p.id]).length;
  const finalSlots: Slot[] | null =
    mode === "random"
      ? slots
      : unassigned > 0
        ? null
        : assignGroupsInOrder(Array.from({ length: teamCount }, (_, i) => manualTeam(i + 1)));
  const problem = finalSlots
    ? lineupError(
        finalSlots,
        participants.map((p) => p.id),
      )
    : `${unassigned}명이 아직 팀에 배정되지 않았어요.`;
  const valid = finalSlots && !problem ? finalSlots : null;
  const fillDefaults = valid ? defaultFillScores(valid, participants) : {};
  // 상대방끼리 티어 차이만큼 낮은 티어가 받는 핸디 (라인업이 완성돼야 계산된다)
  const given = valid
    ? matchupHandicaps(valid, new Map(participants.map((p) => [p.id, p.tier])), handicapTable)
    : new Map<string, number>();
  // 실제 적용할 개인 핸디·꼭두각시 점수 (합의로 바꾼 값이 있으면 그 값)
  const personal = new Map([...given].map(([id, h]) => [id, parseScore(memberEdits[id]) ?? h] as const));
  const fillOf = (teamNo: number) =>
    fillDefaults[teamNo] === undefined ? null : (parseScore(fillEdits[teamNo]) ?? fillDefaults[teamNo]);
  const memberSums = valid ? teamHandicaps(valid, personal) : {};
  // 순 핸디: (팀원 핸디 합 + 꼭두각시 점수)를 팀끼리 비교해 가장 적은 팀을 0으로
  const netDefaults: Record<number, number> = valid
    ? netTeamHandicaps(
        Object.fromEntries(
          Array.from({ length: teamCount }, (_, i) => [i + 1, (memberSums[i + 1] ?? 0) + (fillOf(i + 1) ?? 0)]),
        ),
      )
    : {};
  // 마지막 묶음(상대 없던 사람들)은 꼭두각시와 붙는다
  const puppetGroup = valid && Object.keys(fillDefaults).length > 0 ? Math.max(...valid.map((s) => s.groupNo)) : null;
  const puppetSources = valid
    ? valid.filter((s) => s.groupNo === puppetGroup).map((s) => byId.get(s.memberId)!.name)
    : [];

  const teams = Array.from({ length: teamCount }, (_, i) => {
    const teamNo = i + 1;
    const memberSlots: Slot[] = finalSlots
      ? finalSlots.filter((s) => s.teamNo === teamNo).sort((a, b) => a.groupNo - b.groupNo)
      : manualTeam(teamNo).map((memberId) => ({ memberId, teamNo, groupNo: 0 }));
    const netDefault = netDefaults[teamNo] ?? 0;
    const fillDefault = fillDefaults[teamNo] ?? null;
    const override = overrides[teamNo];
    const net = override ?? String(netDefault);
    return { teamNo, memberSlots, netDefault, fillDefault, override, net };
  });

  function setOverride(teamNo: number, value: string) {
    setOverrides((prev) => ({ ...prev, [teamNo]: value }));
  }

  // 개인 핸디·꼭두각시를 바꾸면 순 핸디 기본값이 다시 계산되므로 팀 합의값은 지운다
  function editMember(id: string, value: string) {
    setMemberEdits((prev) => ({ ...prev, [id]: value }));
    setOverrides({});
  }

  function editFill(teamNo: number, value: string) {
    setFillEdits((prev) => ({ ...prev, [teamNo]: value }));
    setOverrides({});
  }

  function confirm() {
    if (!finalSlots || problem) return;
    const payloadTeams: GamePayload["teams"] = [];
    for (const t of teams) {
      const handicap = Number(t.net);
      if (!(Number.isInteger(handicap) && handicap >= 0 && handicap <= 1000)) {
        return setError(`${teamName(t.teamNo)} 핸디는 0~1000 사이 숫자로 입력해주세요.`);
      }
      if (t.fillDefault !== null && fillEdits[t.teamNo] !== undefined && parseScore(fillEdits[t.teamNo]) === null) {
        return setError(`${teamName(t.teamNo)} 꼭두각시 점수는 0~300 사이 숫자로 입력해주세요.`);
      }
      payloadTeams.push({ teamNo: t.teamNo, handicap, fill: fillOf(t.teamNo) });
    }
    const bad = finalSlots.find(
      (s) => memberEdits[s.memberId] !== undefined && parseScore(memberEdits[s.memberId]) === null,
    );
    if (bad) return setError(`${byId.get(bad.memberId)!.name} 핸디는 0~300 사이 숫자로 입력해주세요.`);
    const members = finalSlots.map((s) => ({ memberId: s.memberId, handicap: personal.get(s.memberId)! }));
    // 추가했다가 다시 뺀 사람은 참석자로 저장하지 않는다
    const newAttendeeIds = added.map((p) => p.id).filter((id) => !excluded.has(id));
    startTransition(async () => {
      const result = await createGame(sessionId, {
        mode,
        slots: finalSlots,
        teams: payloadTeams,
        members,
        newAttendeeIds,
      });
      if (result?.error) setError(result.error);
    });
  }

  // 대진표: 열 = 팀, 행 = 상대 묶음. 라인업이 완성되면 묶음 번호로, 아니면 팀 안 순서로 줄을 맞춘다.
  const rowCount = valid
    ? Math.max(...valid.map((s) => s.groupNo))
    : Math.max(0, ...teams.map((t) => t.memberSlots.length));
  const cellAt = (t: (typeof teams)[number], row: number) =>
    valid ? t.memberSlots.find((s) => s.groupNo === row + 1) : t.memberSlots[row];
  const receiving = teams.filter((t) => t.netDefault > 0 || t.override !== undefined);
  const adjustedTeams = teams.filter((t) => t.override !== undefined && Number(t.override) !== t.netDefault);
  const grid = { gridTemplateColumns: `repeat(${teamCount}, minmax(112px, 1fr))` };
  const notAdded = addable.filter((p) => !byId.has(p.id));
  const searchTerm = addQuery.trim();
  const addMatches = searchTerm ? notAdded.filter((p) => matchesName(p.name, searchTerm)) : [];

  return (
    <div>
      <PageHeader
        back={`/admin/sessions/${sessionId}`}
        backLabel="정모"
        steps={<StepBar current="팀 구성" />}
        title={`${gameNo}게임 팀 구성`}
        sub={`참여 ${participants.length}명${excluded.size > 0 ? ` · 쉬는 사람 ${excluded.size}명` : ""}`}
        action={
          <button onClick={() => setEditPeople(!editPeople)} aria-expanded={editPeople} className={textLink}>
            {editPeople ? "닫기" : "참여자 변경"}
          </button>
        }
      />

      <Content>
        {copiedFrom && <Notice>{copiedFrom}게임 팀을 그대로 불러왔어요. 확인하고 확정하세요.</Notice>}

        {/* 참여자 */}
        {editPeople && (
          <section className="flex flex-col gap-3">
            <ul className="flex flex-wrap gap-2">
              {people.map((p) => {
                const on = !excluded.has(p.id);
                return (
                  <li key={p.id}>
                    <button
                      onClick={() => toggleParticipant(p.id)}
                      aria-pressed={on}
                      className={`${chip(on)} ${on ? "" : "line-through"}`}
                    >
                      {p.name}
                    </button>
                  </li>
                );
              })}
            </ul>
            {notAdded.length > 0 && (
              <>
                <SearchField
                  id="add-member-search"
                  label="추가할 회원 검색"
                  value={addQuery}
                  onChange={(e) => setAddQuery(e.target.value)}
                  placeholder="이름으로 회원 추가 (초성도 돼요)"
                />
                {searchTerm &&
                  (addMatches.length > 0 ? (
                    // 이름을 눌러도 검색창 포커스가 유지되어 키보드가 내려가지 않게 한다
                    <ul onPointerDown={(e) => e.preventDefault()} className="flex flex-wrap gap-2">
                      {addMatches.map((p) => (
                        <li key={p.id}>
                          <button onClick={() => addParticipant(p)} aria-label={`${p.name} 추가`} className={chip(false)}>
                            <Icon name="plus" size={16} />
                            {p.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="type-support text-muted">
                      추가할 수 있는 회원 중 “{searchTerm}” 이름이 없어요.
                    </p>
                  ))}
              </>
            )}
          </section>
        )}

        {/* 팀 형태 */}
        <section className="flex flex-col gap-2">
          <SectionTitle>형태</SectionTitle>
          <div className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5">
            {formations(participants.length).map((f) => {
              const on = teamCount === f.teams;
              return (
                <button key={f.teams} onClick={() => changeTeamCount(f.teams)} aria-pressed={on} className={chip(on)}>
                  {f.teams === participants.length ? "개인전" : f.sizes.join(" · ")}
                  {f.teams === defaultTeamCount(participants.length) && <span className="font-normal">추천</span>}
                </button>
              );
            })}
          </div>
        </section>

        {/* 구성 방식 */}
        <section className="flex flex-col gap-3">
          <Segmented
            label="배정 방식"
            value={mode}
            onSelect={(m) => changeMode(m as "random" | "manual")}
            options={[
              { key: "random", label: "랜덤 배정" },
              { key: "manual", label: "직접 구성" },
            ]}
          />
          <p className="type-support text-muted">
            {mode === "random"
              ? "에버가 비슷한 사람끼리 상대가 돼요."
              : "팀 글자를 눌러 배정하세요. 팀 안에서 같은 순번끼리 상대방이에요."}
          </p>

          {/* 직접 구성: 배정 목록 */}
          {mode === "manual" && (
            <List as="ul">
              {participants
                .map((p) => byId.get(p.id)!)
                .map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 py-2">
                    <span className="flex min-w-24 flex-1 flex-col">
                      <span className="type-strong truncate">{p.name}</span>
                      <span className="type-support text-muted">{tierLabel(p.tier)}</span>
                    </span>
                    <span className="flex flex-wrap justify-end gap-1">
                      {Array.from({ length: teamCount }, (_, i) => i + 1).map((t) => (
                        <button
                          key={t}
                          onClick={() => assignManual(p.id, t)}
                          aria-pressed={manual[p.id] === t}
                          aria-label={`${p.name} ${teamName(t)}`}
                          className={`num-small size-11 rounded-control ${
                            manual[p.id] === t ? "bg-accent text-white" : "border border-edge"
                          }`}
                        >
                          {teamLetter(t)}
                        </button>
                      ))}
                    </span>
                  </li>
                ))}
            </List>
          )}
        </section>

        {/* 대진표 */}
        <section className="flex flex-col gap-3">
          <SectionTitle
            note={
              valid ? (
                <button
                  onClick={() => setEditHandicaps(!editHandicaps)}
                  aria-pressed={editHandicaps}
                  className="type-support-strong -my-3 inline-flex min-h-11 items-center gap-1 text-foreground"
                >
                  {editHandicaps ? "수정 완료" : "개인 핸디 수정"}
                </button>
              ) : (
                "가로 한 줄 = 서로의 상대"
              )
            }
          >
            대진표
          </SectionTitle>

          <DndContext
            id="team-builder"
            sensors={sensors}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragCancel={() => setDragging(null)}
          >
            <div className="scrollbar-none -mx-5 overflow-x-auto px-5 py-0.5">
              <div className="flex min-w-fit flex-col gap-2">
                <div className="grid gap-2" style={grid}>
                  {teams.map((t) => (
                    <DropZone key={t.teamNo} id={`t:${t.teamNo}`} enabled={mode === "manual"}>
                      <span className="type-support flex items-center gap-2 text-muted">
                        <TeamBadge teamNo={t.teamNo} />
                        {t.memberSlots.length}명
                      </span>
                    </DropZone>
                  ))}
                </div>

                {Array.from({ length: rowCount }, (_, row) => (
                  <div key={row} className="grid items-stretch gap-2" style={grid}>
                    {teams.map((t) => {
                      const s = cellAt(t, row);
                      if (s) {
                        const p = byId.get(s.memberId)!;
                        const h = personal.get(s.memberId) ?? 0;
                        const base = given.get(s.memberId) ?? 0;
                        return (
                          <DragCell key={s.memberId} id={s.memberId} dragging={dragging} disabled={editHandicaps}>
                            <span className="type-strong truncate">{p.name}</span>
                            {editHandicaps ? (
                              <HandicapInput
                                label={`${p.name} 핸디`}
                                value={memberEdits[s.memberId] ?? String(base)}
                                base={base}
                                current={h}
                                onChange={(v) => editMember(s.memberId, v)}
                              />
                            ) : (
                              <span className="type-support text-muted">
                                {tierLabel(p.tier)}
                                {valid && ` · 핸디 ${h > 0 ? `+${h}` : 0}`}
                                {valid && h !== base && ` (기본 ${base})`}
                              </span>
                            )}
                          </DragCell>
                        );
                      }
                      // 인원이 적은 팀의 마지막 묶음 = 꼭두각시
                      if (valid && row + 1 === puppetGroup && t.fillDefault !== null) {
                        return (
                          <div
                            key={`p${t.teamNo}`}
                            className="flex min-h-[70px] flex-col justify-center rounded-inner bg-fill px-3 py-2 text-muted"
                          >
                            <span className="type-strong">{PUPPET}</span>
                            <span className="type-support">{fillOf(t.teamNo)}점</span>
                          </div>
                        );
                      }
                      return (
                        <DropZone key={`e${t.teamNo}`} id={`t:${t.teamNo}:${row}`} enabled={mode === "manual"}>
                          <div className="min-h-[70px] rounded-inner border border-dashed border-edge" />
                        </DropZone>
                      );
                    })}
                  </div>
                ))}
                {rowCount === 0 && <p className="type-body py-5 text-muted">아직 아무도 배정되지 않았어요.</p>}

                {valid && (
                  <div className="grid gap-2 pt-2" style={grid}>
                    {teams.map((t) => {
                      const receives = receiving.includes(t);
                      return (
                        <Field
                          key={t.teamNo}
                          label={`${teamName(t.teamNo)} 핸디`}
                          htmlFor={`team-handicap-${t.teamNo}`}
                          unit="점"
                        >
                          <input
                            id={`team-handicap-${t.teamNo}`}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            // 받을 핸디가 없는 팀은 0으로 고정
                            disabled={!receives}
                            value={receives ? t.net : "0"}
                            onChange={(e) => setOverride(t.teamNo, e.target.value)}
                            onFocus={(e) => e.target.select()}
                            className={`${textInput} disabled:border-transparent disabled:bg-fill disabled:text-muted`}
                          />
                        </Field>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <DragOverlay dropAnimation={null}>
              {dragging && (
                <div className="flex min-h-[70px] flex-col justify-center rounded-inner bg-surface px-3 py-2 shadow-lg ring-2 ring-accent">
                  <span className="type-strong">{byId.get(dragging)!.name}</span>
                  <span className="type-support text-muted">{tierLabel(byId.get(dragging)!.tier)}</span>
                </div>
              )}
            </DragOverlay>
          </DndContext>

          <p className="type-support text-muted">
            이름을 길게 눌러 다른 칸으로 옮길 수 있어요. 같은 팀 안에서 순서를 바꾸면 상대가 바뀌어요. 핸디는 같은 줄
            상대와 비교해 받는 값이에요.
            {adjustedTeams.length > 0 &&
              ` 합의 조정: ${adjustedTeams.map((t) => `${teamName(t.teamNo)} 기본 ${t.netDefault}`).join(", ")}.`}
          </p>

          {/* 꼭두각시 점수 */}
          {teams
            .filter((t) => t.fillDefault !== null)
            .map((t) => (
              <div key={t.teamNo} className="flex items-center gap-3 border-b border-separator py-3">
                <label htmlFor={`puppet-${t.teamNo}`} className="flex min-w-0 flex-1 flex-col">
                  <span className="type-strong">{teamName(t.teamNo)} 꼭두각시 점수</span>
                  <span className="type-support text-muted">
                    {puppetSources.join(" · ")} 평균 {t.fillDefault}
                    {fillOf(t.teamNo) !== t.fillDefault ? " · 합의로 수정함" : " · 합의로 수정"}
                  </span>
                </label>
                <input
                  id={`puppet-${t.teamNo}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={300}
                  value={fillEdits[t.teamNo] ?? String(t.fillDefault)}
                  onChange={(e) => editFill(t.teamNo, e.target.value)}
                  onFocus={(e) => e.target.select()}
                  className={numberInput}
                />
              </div>
            ))}
        </section>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => reshuffle()} disabled={pending || mode !== "random"} className={secondaryButton}>
            <Icon name="shuffle" />
            다시 섞기
          </button>
          {previousGameId && !copiedFrom ? (
            <Link href={`/admin/sessions/${sessionId}/games/new?from=${previousGameId}`} className={secondaryButton}>
              <Icon name="repeat" />
              이전 팀 그대로
            </Link>
          ) : (
            <button disabled className={secondaryButton}>
              <Icon name="repeat" />
              이전 팀 그대로
            </button>
          )}
        </div>
      </Content>

      <BottomBar>
        {(error || problem) && <p className="type-support text-center text-danger">{error ?? problem}</p>}
        <button onClick={confirm} disabled={pending || !!problem} className={primaryButton}>
          {pending ? "저장 중…" : "팀 확정하고 게임 시작"}
        </button>
      </BottomBar>
    </div>
  );
}

/** 놓을 수 있는 자리 (직접 구성에서 팀 머리글·빈 칸에 놓으면 그 팀으로 옮긴다) */
function DropZone({ id, enabled, children }: { id: string; enabled: boolean; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: !enabled });
  return (
    <div ref={setNodeRef} className={`rounded-inner ${isOver ? "ring-2 ring-accent" : ""}`}>
      {children}
    </div>
  );
}

/** 끌 수 있고, 다른 사람을 위에 놓으면 자리를 바꾸는 칸 */
function DragCell({
  id,
  dragging,
  disabled,
  children,
}: {
  id: string;
  dragging: string | null;
  /** 핸디 입력 중에는 끌지 않는다 (입력칸 터치가 끌기로 잡히지 않게) */
  disabled: boolean;
  children: ReactNode;
}) {
  const drag = useDraggable({ id, disabled });
  const drop = useDroppable({ id: `m:${id}`, disabled });
  const target = drop.isOver && dragging !== null && dragging !== id;
  return (
    <div
      ref={(node) => {
        drag.setNodeRef(node);
        drop.setNodeRef(node);
      }}
      {...drag.attributes}
      {...drag.listeners}
      className={`flex min-h-[70px] min-w-0 touch-manipulation flex-col justify-center rounded-inner border border-edge px-3 py-2 select-none [-webkit-touch-callout:none] ${
        disabled ? "" : "cursor-grab"
      } ${drag.isDragging ? "opacity-30" : ""} ${target ? "bg-fill ring-2 ring-accent" : ""}`}
    >
      {children}
    </div>
  );
}

/** 개인 핸디 입력칸 (대진표 칸 안) */
function HandicapInput({
  label,
  value,
  base,
  current,
  onChange,
}: {
  label: string;
  value: string;
  base: number;
  current: number;
  onChange: (value: string) => void;
}) {
  return (
    <span className="flex items-center gap-1">
      <span className="type-support text-muted">+</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={300}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.target.select()}
        className="num-small h-9 w-14 min-w-0 rounded-inner border border-edge bg-surface text-center text-base outline-none focus:border-accent focus:ring-1 focus:ring-accent"
      />
      {current !== base && <span className="type-support text-muted">기본 {base}</span>}
    </span>
  );
}
