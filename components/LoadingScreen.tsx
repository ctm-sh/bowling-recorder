// 화면 이동 중 보여줄 뼈대 (loading.tsx에서 사용)
export function LoadingScreen() {
  return (
    <div aria-busy="true" aria-label="불러오는 중" className="animate-pulse px-5 pt-9">
      <div className="h-4 w-24 rounded-inner bg-fill" />
      <div className="mt-3 h-8 w-40 rounded-inner bg-fill" />
      <div className="mt-8 flex flex-col gap-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2 border-b border-separator pb-4">
            <div className="h-4 w-32 rounded-inner bg-fill" />
            <div className="h-3 w-48 rounded-inner bg-fill" />
          </div>
        ))}
      </div>
    </div>
  );
}
