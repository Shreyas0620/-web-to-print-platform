export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-56 rounded bg-[#E7E7E0]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-lg border border-[#E7E7E0] bg-white p-5"
          />
        ))}
      </div>
      <div className="h-64 rounded-lg border border-[#E7E7E0] bg-white p-6" />
    </div>
  );
}
