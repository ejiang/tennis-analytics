import { Badge } from '@/components/ui/badge'

const TONE: Record<string, { label: string; variant: 'secondary' | 'destructive' | 'outline' }> = {
  out_of_scope: { label: 'Out of scope', variant: 'secondary' },
  unsupported: { label: 'Not available', variant: 'secondary' },
  needs_clarification: { label: 'Needs clarification', variant: 'outline' },
  error: { label: 'Error', variant: 'destructive' },
}

export default function InfoMessage({ status, message }: { status: string; message: string }) {
  const tone = TONE[status] ?? { label: status, variant: 'outline' as const }
  return (
    <div className="border rounded-lg p-4 space-y-2">
      <Badge variant={tone.variant}>{tone.label}</Badge>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  )
}
