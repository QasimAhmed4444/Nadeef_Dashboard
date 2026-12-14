import { useEffect, useId, useRef, useState } from 'react'

function useWidth(min = 240) {
  const ref = useRef(null)
  const [w, setW] = useState(600)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(min, Math.floor(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [min])
  return [ref, w]
}

// Small filled area for KPI cards.
export function AreaSpark({ values, color, height = 44 }) {
  const [ref, w] = useWidth(80)
  const id = useId().replace(/:/g, '')
  if (!values.length) return <div ref={ref} style={{ height }} />
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1
  const x = (i) => (values.length === 1 ? w / 2 : (i / (values.length - 1)) * w)
  const y = (v) => height - 4 - ((v - lo) / span) * (height - 10)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  return (
    <div ref={ref} style={{ height }}>
      <svg width={w} height={height} aria-hidden="true" style={{ display: 'block' }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".22" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <path d={`${line}L${w},${height}L0,${height}Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  )
}

// One series with an area fill, a dashed target line and a hover tooltip.
export function TrendChart({ data, valueKey, color, target = 95, height = 280, label }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const id = useId().replace(/:/g, '')
  const pad = { l: 44, r: 16, t: 16, b: 30 }
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b
  const vals = data.map((d) => d[valueKey])
  const lo = Math.max(0, Math.floor((Math.min(...vals, target) - 3) / 5) * 5)
  const hi = 100
  const x = (i) => pad.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw)
  const y = (v) => pad.t + ih - ((v - lo) / (hi - lo)) * ih
  const ticks = [lo, (lo + hi) / 2, hi]
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 72)))
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d[valueKey])}`).join('')
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left - pad.l) / iw) * (data.length - 1)))))
  }
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg width={w} height={height} onMouseMove={move} onMouseLeave={() => setHover(null)} role="img" aria-label={`${label} over time`}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".18" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#EFE8DC" />
            <text x={pad.l - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#9A8F80">{Math.round(t)}%</text>
          </g>
        ))}
        <line x1={pad.l} x2={w - pad.r} y1={y(target)} y2={y(target)} stroke="#98A2B3" strokeDasharray="4 4" />
        <text x={w - pad.r} y={y(target) - 6} textAnchor="end" fontSize="11" fill="#667085">Target {target}%</text>
        <path d={`${line}L${x(data.length - 1)},${pad.t + ih}L${x(0)},${pad.t + ih}Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => ((i % every === 0 && data.length - 1 - i >= every * 0.6) || i === data.length - 1) && (
          <text key={d.key} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="#9A8F80">{d.label}</text>
        ))}
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="#D0D5DD" />
            <circle cx={x(hover)} cy={y(data[hover][valueKey])} r="5" fill={color} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hover != null && (
        <div className="d-tip" style={{ left: Math.min(Math.max(x(hover) - 70, 0), w - 150), top: Math.max(0, y(data[hover][valueKey]) - 64) }}>
          <span>{data[hover].label}</span>
          <strong>{data[hover][valueKey].toFixed(1)}%</strong>
        </div>
      )}
    </div>
  )
}

// Donut with the total in the middle.
export function Donut({ parts, size = 168, thickness = 22, centerLabel }) {
  const [hover, setHover] = useState(null)
  const total = parts.reduce((s, p) => s + p.value, 0) || 1
  const r = (size - thickness) / 2, c = 2 * Math.PI * r
  let acc = 0
  const shown = hover != null ? parts[hover] : null
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Problems by type">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F1ECE3" strokeWidth={thickness} />
        {parts.map((p, i) => {
          const len = (p.value / total) * c
          const gap = parts.length > 1 ? 3 : 0
          const el = (
            <circle key={p.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={hover === i ? thickness + 4 : thickness}
              strokeDasharray={`${Math.max(0, len - gap)} ${c}`} strokeDashoffset={-acc} transform={`rotate(-90 ${size / 2} ${size / 2})`}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ transition: 'stroke-width .15s', cursor: 'pointer' }} />
          )
          acc += len
          return el
        })}
      </svg>
      <div className="donut-center">
        <strong>{(shown ? shown.value : total).toLocaleString()}</strong>
        <span>{shown ? shown.name : centerLabel}</span>
      </div>
    </div>
  )
}

// shorten a label to the space it has
const fit = (t, space) => { const n = Math.max(4, Math.floor((space - 6) / 6.6)); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t }

// Columns per group, stacked by part, with a hover tooltip.
export function StackedColumns({ groups, keys, height = 260, onPick, selected }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const pad = { l: 44, r: 8, t: 24, b: 46 }
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b
  const totals = groups.map((g) => keys.reduce((s, k) => s + g.values[k.key], 0))
  const max = Math.max(1, ...totals)
  const mag = Math.pow(10, Math.floor(Math.log10(max)))
  const nice = Math.ceil(max / mag) * mag
  const step = iw / groups.length
  const bw = Math.min(56, step * 0.56)
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg width={w} height={height} role="img" aria-label="Problems by branch" onMouseLeave={() => setHover(null)}>
        {[0, nice / 2, nice].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={pad.t + ih - (t / nice) * ih} y2={pad.t + ih - (t / nice) * ih} stroke="#EFE8DC" />
            <text x={pad.l - 10} y={pad.t + ih - (t / nice) * ih + 4} textAnchor="end" fontSize="11" fill="#9A8F80">{t >= 1000 ? `${(t / 1000).toLocaleString()}k` : t}</text>
          </g>
        ))}
        {groups.map((g, i) => {
          const cx = pad.l + i * step + step / 2
          let yb = pad.t + ih
          const dim = (hover != null && hover !== i) || (selected && selected !== g.key)
          return (
            <g key={g.key} onMouseEnter={() => setHover(i)} onClick={onPick ? () => onPick(g.key) : undefined} style={{ cursor: onPick ? 'pointer' : 'default' }}>
              <rect x={pad.l + i * step} y={pad.t} width={step} height={ih} fill="transparent" />
              {keys.map((k, ki) => {
                const h = (g.values[k.key] / nice) * ih
                yb -= h
                const top = ki === keys.length - 1
                return <rect key={k.key} x={cx - bw / 2} y={yb + (ki ? 1 : 0)} width={bw} height={Math.max(0, h - (ki ? 1 : 0))} rx={top ? 4 : 0} fill={k.color} opacity={dim ? 0.35 : 1} />
              })}
              <text x={cx} y={pad.t + ih - (totals[i] / nice) * ih - 7} textAnchor="middle" fontSize="12" fontWeight="600" fill="#2F3B4C">{totals[i] >= 1000 ? (totals[i] / 1000).toFixed(1) + 'k' : totals[i]}</text>
              <text x={cx} y={height - 26} textAnchor="middle" fontSize="12" fill="#3B4656" fontWeight="500">{fit(g.name, step)}<title>{g.name}</title></text>
              <text x={cx} y={height - 10} textAnchor="middle" fontSize="11" fill="#9A8F80">{fit(g.sub, step)}</text>
            </g>
          )
        })}
      </svg>
      {hover != null && (
        <div className="d-tip wide" style={{ left: Math.min(pad.l + hover * step + step / 2 + 16, w - 190), top: 8 }}>
          <span>{groups[hover].name}{groups[hover].sub ? ' · ' + groups[hover].sub : ''}</span>
          <strong>{totals[hover].toLocaleString()} problems</strong>
          {keys.map((k) => <em key={k.key}><i style={{ background: k.color }} />{k.name}<b>{groups[hover].values[k.key].toLocaleString()}</b></em>)}
        </div>
      )}
    </div>
  )
}
