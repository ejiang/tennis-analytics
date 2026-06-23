export default function SingleValue({ rows }: { rows: Record<string, unknown>[] }) {
  const row = rows[0]
  if (!row) return null

  return (
    <div className="border rounded-lg p-6 text-center space-y-1">
      <div className="text-3xl font-semibold tabular-nums">{String(row.value)}</div>
      <div className="text-sm text-muted-foreground">{String(row.label)}</div>
    </div>
  )
}
