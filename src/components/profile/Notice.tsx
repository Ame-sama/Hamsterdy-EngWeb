export function Notice({ kind, children }: { kind: "success" | "error"; children: React.ReactNode }) {
  const styles =
    kind === "success"
      ? "bg-green-50 text-green-800 ring-green-200"
      : "bg-red-50 text-red-700 ring-red-200";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ring-1 ${styles}`}>
      {children}
    </div>
  );
}
