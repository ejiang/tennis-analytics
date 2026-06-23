import { scaleLinear, scaleTime } from 'd3-scale'
import { line as d3line, curveMonotoneX } from 'd3-shape'
import { extent } from 'd3-array'

export interface TrendPointRow {
  date: number
  value: number
  series?: string | null
}

const COLORS = ['#3b82f6', '#f97316', '#22c55e', '#a855f7', '#ef4444']

const WIDTH = 600
const HEIGHT = 280
const MARGIN = { top: 16, right: 16, bottom: 28, left: 40 }

function parseYyyymmdd(yyyymmdd: number): Date {
  const s = String(yyyymmdd)
  return new Date(parseInt(s.slice(0, 4)), parseInt(s.slice(4, 6)) - 1, parseInt(s.slice(6, 8)))
}

function formatTick(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
}

export default function TrendChart({ rows }: { rows: TrendPointRow[] }) {
  if (rows.length < 2) return null

  const points = rows
    .map((r) => ({ date: parseYyyymmdd(r.date), value: r.value, series: r.series ?? 'value' }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())

  const seriesNames = Array.from(new Set(points.map((p) => p.series)))
  const seriesGroups = seriesNames.map((name) => ({
    name,
    points: points.filter((p) => p.series === name),
  }))

  const [xMin, xMax] = extent(points, (p) => p.date) as [Date, Date]
  const [yMinRaw, yMaxRaw] = extent(points, (p) => p.value) as [number, number]
  const yPad = (yMaxRaw - yMinRaw) * 0.1 || 1

  const innerWidth = WIDTH - MARGIN.left - MARGIN.right
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom

  const x = scaleTime().domain([xMin, xMax]).range([0, innerWidth])
  const y = scaleLinear().domain([yMinRaw - yPad, yMaxRaw + yPad]).range([innerHeight, 0])

  const lineGen = d3line<{ date: Date; value: number }>()
    .x((p) => x(p.date))
    .y((p) => y(p.value))
    .curve(curveMonotoneX)

  const xTicks = x.ticks(5)
  const yTicks = y.ticks(4)

  return (
    <div className="border rounded-lg p-4">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full h-auto" role="img">
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {yTicks.map((t) => (
            <g key={t}>
              <line
                x1={0}
                x2={innerWidth}
                y1={y(t)}
                y2={y(t)}
                stroke="currentColor"
                className="text-border"
                strokeWidth={1}
              />
              <text
                x={-8}
                y={y(t)}
                textAnchor="end"
                dominantBaseline="middle"
                fill="currentColor"
                className="text-muted-foreground text-[10px]"
              >
                {t}
              </text>
            </g>
          ))}
          {xTicks.map((t, i) => (
            <text
              key={i}
              x={x(t)}
              y={innerHeight + 18}
              textAnchor="middle"
              fill="currentColor"
              className="text-muted-foreground text-[10px]"
            >
              {formatTick(t)}
            </text>
          ))}
          {seriesGroups.map((g, i) => (
            <path
              key={g.name}
              d={lineGen(g.points) ?? undefined}
              fill="none"
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
            />
          ))}
        </g>
      </svg>
      {seriesGroups.length > 1 && (
        <div className="flex flex-wrap gap-3 mt-2 justify-center">
          {seriesGroups.map((g, i) => (
            <div key={g.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: COLORS[i % COLORS.length] }}
              />
              {g.name}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
