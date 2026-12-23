import Link from "next/link";
import { START_HREF, START_LABEL } from "@/lib/brand";
import { primaryButton } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col justify-center gap-2 px-5">
      <span className="type-support text-muted">404</span>
      <h1 className="type-title">거터예요</h1>
      <p className="type-body text-muted">찾는 페이지가 없거나 삭제됐어요.</p>
      <Link href={START_HREF} className={`${primaryButton} mt-6`}>
        {START_LABEL}
      </Link>
    </main>
  );
}
