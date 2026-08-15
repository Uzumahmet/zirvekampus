/**
 * Global Yükleme Sayfası (Loading State)
 * ───────────────────────────────────────
 * Sayfa geçişlerinde Suspense boundary olarak gösterilir.
 */
export default function Loading() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4">
        {/* Dönen Yükleme Spinner'ı */}
        <div className="w-10 h-10 rounded-full border-[3px] border-primary/20 border-t-primary animate-spin" />
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          Yükleniyor...
        </span>
      </div>
    </div>
  );
}
