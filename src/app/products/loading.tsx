export default function ProductsLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8 animate-pulse">
      <div className="space-y-3 border-b border-[#E7E7E0] pb-8">
        <div className="h-3 w-36 rounded bg-[#E7E7E0]" />
        <div className="h-9 w-80 rounded bg-[#E7E7E0]" />
        <div className="h-4 w-96 rounded bg-[#E7E7E0]" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-80 rounded-lg border border-[#E7E7E0] bg-white p-4 space-y-3"
          >
            <div className="h-44 rounded bg-[#E7E7E0]/70" />
            <div className="h-4 w-24 rounded bg-[#E7E7E0]" />
            <div className="h-5 w-48 rounded bg-[#E7E7E0]" />
          </div>
        ))}
      </div>
    </div>
  );
}
