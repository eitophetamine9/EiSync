export default function DeckLoading() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1680px] flex-col gap-3 px-3 py-3 sm:px-4">
      <div className="h-14 w-full animate-pulse rounded-[2px] border border-border/70 bg-deck/80" />
      <div className="h-24 w-full animate-pulse rounded-[2px] border border-border/70 bg-deck/75" />
      <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="h-[460px] animate-pulse rounded-[2px] border border-border/70 bg-deck/70 lg:col-span-4" />
        <div className="h-[460px] animate-pulse rounded-[2px] border border-border/70 bg-deck/75 lg:col-span-5" />
        <div className="h-[460px] animate-pulse rounded-[2px] border border-border/70 bg-deck/70 lg:col-span-3" />
      </div>
      <div className="h-20 w-full animate-pulse rounded-[2px] border border-border/70 bg-deck/85" />
    </div>
  );
}
