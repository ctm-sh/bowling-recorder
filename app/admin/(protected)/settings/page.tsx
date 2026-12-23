import { ActionButton } from "@/components/ActionButton";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { Content, List, ListRow, secondaryButton, SectionTitle, textButton } from "@/components/ui";
import { getSettings } from "@/lib/db/settings";
import { googleConfigured, serviceAccountEmail } from "@/lib/sheets/google";
import { logout } from "../../actions";
import { syncNow } from "./actions";
import { SettingsForm } from "./SettingsForm";

export default async function AdminSettingsPage() {
  const settings = await getSettings();
  const connected = googleConfigured();
  const email = serviceAccountEmail();
  const sheetUrl = settings.sheet_id ? `https://docs.google.com/spreadsheets/d/${settings.sheet_id}/edit` : "";
  const ready = connected && !!settings.sheet_id;

  return (
    <>
      <PageHeader title="설정" />
      <Content gap="gap-10">
        <SettingsForm
          table={settings.handicap_table}
          fee={settings.default_fee}
          recentN={settings.recent_n}
          sheetUrl={sheetUrl}
        />

        <section>
          <SectionTitle>데이터</SectionTitle>
          <List>
            <ListRow
              title="구글 시트 내보내기"
              tag={
                !connected
                  ? "연결 안 됨"
                  : !settings.sheet_id
                    ? "시트 미설정"
                    : settings.last_sync_error
                      ? "오류"
                      : "연결됨"
              }
              sub="점수기록지 탭 · 정모 마감 때 자동 반영"
            />
            <ListRow title="서비스 계정" sub={connected ? email : "—"} />
            {settings.sheet_id && (
              <a href={sheetUrl} target="_blank" rel="noreferrer" className="block active:bg-fill">
                <ListRow title="시트 열기" sub="구글 시트를 새 창에서 열어요" />
              </a>
            )}
            <ListRow
              title="마지막 반영"
              sub={
                settings.last_synced_at
                  ? new Date(settings.last_synced_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })
                  : "—"
              }
            />
          </List>
          {settings.last_sync_error && (
            <p className="type-support py-3 text-danger">마지막 오류: {settings.last_sync_error}</p>
          )}
          {ready ? (
            <div className="pt-4">
              <ActionButton action={syncNow} className={secondaryButton}>
                지금 내보내기
              </ActionButton>
            </div>
          ) : (
          <details className="group border-b border-separator" open={!connected}>
            <summary className="flex cursor-pointer list-none items-center gap-3 py-3">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-strong">연결 방법</span>
                  <span className="type-support text-muted">처음 한 번만 설정해요</span>
                </span>
                <Icon name="chevronRight" className="text-faint transition-transform group-open:rotate-90" />
              </summary>
            <ol className="type-support list-decimal space-y-1 pb-4 pl-5 text-muted">
              {!connected && (
                <>
                  <li>console.cloud.google.com에서 프로젝트를 만들고 &quot;Google Sheets API&quot;를 사용 설정해요.</li>
                  <li>IAM → 서비스 계정 만들기 → 키 → JSON 키를 내려받아요.</li>
                  <li>
                    JSON의 <code>client_email</code>을 <code>GOOGLE_SERVICE_ACCOUNT_EMAIL</code>에,{" "}
                    <code>private_key</code>를 <code>GOOGLE_PRIVATE_KEY</code>에 넣어요 (.env.local / 배포 환경 변수).
                  </li>
                  <li>서버를 다시 시작해요.</li>
                </>
              )}
              <li>내보낼 구글 시트를 서비스 계정 이메일에 &quot;편집자&quot;로 공유해요.</li>
              <li>위 설정에 시트 주소를 붙여넣고 저장해요.</li>
            </ol>
          </details>
          )}
        </section>

        <form action={logout}>
          <button className={textButton}>운영진 로그아웃</button>
        </form>
      </Content>
    </>
  );
}
