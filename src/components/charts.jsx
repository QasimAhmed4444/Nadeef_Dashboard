import { useEffect, useRef, useState } from 'react'

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(600)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

// Lines on one axis with a hover crosshair and tooltip.
export function LineChart({ data, series, height = 240, unit = '%', yMin }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const pad = { l: 40, r: 76, t: 12, b: 28 }
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b
  const vals = data.flatMap((d) => series.map((s) => d[s.key]))
  const lo = yMin ?? Math.max(0, Math.floor((Math.min(...vals) - 2) / 5) * 5)
  const hi = 100
  const x = (i) => pad.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw)
  const y = (v) => pad.t + ih - ((v - lo) / (hi - lo)) * ih
  const ticks = [lo, lo + (hi - lo) / 2, hi]
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 70)))

  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left - pad.l) / iw) * (data.length - 1))
    setHover(Math.max(0, Math.min(data.length - 1, i)))
  }
  // end labels, nudged apart so they never collide
  const ends = series.map((s) => ({ ...s, y: y(data[data.length - 1][s.key]) })).sort((a, b) => a.y - b.y)
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg width={w} height={height} onMouseMove={move} onMouseLeave={() => setHover(null)} role="img" aria-label="Compliance over time">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#EEF1F3" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#5B6670">{Math.round(t)}{unit}</text>
          </g>
        ))}
        {data.map((d, i) => (i % every === 0 || i === data.length - 1) && (
          <text key={d.key} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="#5B6670">{d.label}</text>
        ))}
        {series.map((s) => (
          <path key={s.key} d={data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d[s.key])}`).join('')} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {ends.map((s) => (
          <text key={s.key} x={w - pad.r + 8} y={s.y + 4} fontSize="12" fill="#1B2228" fontWeight="500">{s.name}</text>
        ))}
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="#9AA6AB" strokeDasharray="3 3" />
            {series.map((s) => <circle key={s.key} cx={x(hover)} cy={y(data[hover][s.key])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />)}
          </g>
        )}
      </svg>
      {hover != null && (
        <div className="tip" style={{ left: Math.min(x(hover) + 12, w - 170), top: 8 }}>
          <strong>{data[hover].label}</strong>
          {series.map((s) => (
            <span key={s.key}><i style={{ background: s.color }} />{s.name}<b>{data[hover][s.key].toFixed(1)}{unit}</b></span>
          ))}
        </div>
      )}
    </div>
  )
}

// Vertical columns, one series, with a hover tooltip.
export function ColumnChart({ data, valueKey, labelKey, color = '#257de0', height = 200, format = (v) => v, highlight }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const pad = { l: 34, r: 8, t: 10, b: 26 }
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b
  const max = Math.max(1, ...data.map((d) => d[valueKey]))
  const step = iw / data.length
  const bw = Math.max(4, step - 2)
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 44)))
  const nice = Math.max(4, Math.ceil(max / 4) * 4)
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg width={w} height={height} role="img" aria-label="Problems by hour of day" onMouseLeave={() => setHover(null)}>
        {[0, nice / 2, nice].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={pad.t + ih - (t / nice) * ih} y2={pad.t + ih - (t / nice) * ih} stroke="#EEF1F3" />
            <text x={pad.l - 6} y={pad.t + ih - (t / nice) * ih + 4} textAnchor="end" fontSize="11" fill="#5B6670">{t}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const h = (d[valueKey] / nice) * ih
          const bx = pad.l + i * step + (step - bw) / 2
          const on = highlight && highlight(d)
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={pad.l + i * step} y={pad.t} width={step} height={ih} fill="transparent" />
              <path d={`M${bx},${pad.t + ih} V${pad.t + ih - h + Math.min(4, h)} q0,-4 4,-4 H${bx + bw - 4} q4,0 4,4 V${pad.t + ih} Z`} fill={color} opacity={hover == null || hover === i ? (on ? 1 : 0.75) : 0.35} />
              {(i % every === 0) && <text x={bx + bw / 2} y={height - 8} textAnchor="middle" fontSize="11" fill="#5B6670">{d[labelKey]}</text>}
            </g>
          )
        })}
      </svg>
      {hover != null && (
        <div className="tip" style={{ left: Math.min(pad.l + hover * step + step, w - 150), top: 4 }}>
          <strong>{data[hover][labelKey]}</strong><span>{format(data[hover][valueKey])}</span>
        </div>
      )}
    </div>
  )
}

// Horizontal bars with the name and value written on each row.
export function BarList({ rows, max, onPick, selected, format = (v) => v }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {rows.map((r) => (
        <button key={r.key} className={'barrow' + (selected === r.key ? ' on' : '')} onClick={onPick ? () => onPick(r.key) : undefined} disabled={!onPick} title={`${r.name}: ${format(r.value)}`}>
          <span className="barrow-name">{r.swatch && <span className="sq" style={{ width: 12, height: 12, borderColor: r.swatch }} />}{r.name}{r.sub && <em>{r.sub}</em>}</span>
          <span className="barrow-track"><span style={{ width: `${(r.value / top) * 100}%`, background: r.color }} /></span>
          <span className="barrow-val">{format(r.value)}</span>
        </button>
      ))}
    </div>
  )
}

// Tiny trend line for KPI cells.
export function Sparkline({ values, color = '#5B6670', width = 84, height = 26 }) {
  if (!values.length) return null
  const lo = Math.min(...values), hi = Math.max(...values)
  const span = hi - lo || 1
  const x = (i) => (values.length === 1 ? width / 2 : (i / (values.length - 1)) * (width - 4) + 2)
  const y = (v) => height - 3 - ((v - lo) / span) * (height - 6)
  return (
    <svg width={width} height={height} aria-hidden="true" style={{ display: 'block' }}>
      <path d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')} fill="none" stroke={color} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="2.5" fill={color} />
    </svg>
  )
}
