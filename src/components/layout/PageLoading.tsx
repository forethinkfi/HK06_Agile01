export function PageLoading({ label = "불러오는 중이에요" }: { label?: string }) {
  return (
    <div role="status" className="flex flex-1 items-center justify-center py-24 t-body-sm text-ink-3">
      {label}
    </div>
  );
}
