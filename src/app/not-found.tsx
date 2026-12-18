import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-5 text-center">
      <h1 className="t-heading-sm">찾는 화면이 없어요</h1>
      <p className="t-body-sm text-ink-2">사건이나 기사가 내려갔거나 주소가 바뀌었을 수 있어요.</p>
      <ButtonLink href="/home" size="md" className="mt-2">
        홈으로
      </ButtonLink>
    </main>
  );
}
