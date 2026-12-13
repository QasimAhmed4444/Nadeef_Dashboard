import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LABELS, seedAccuracy } from '../data/seed.js'

export default function Accuracy() {
  const models = Object.keys(seedAccuracy)
  const [model, setModel] = useState(models[0])
  const [sort, setSort] = useState('label')
  const rows = seedAccuracy[model].map(([k, chk, cor, miss]) => ({ k, chk, cor, wrong: chk - cor, miss, pct: Math.round((cor / chk) * 100) }))
  if (sort === 'worst') rows.sort((a, b) => a.pct - b.pct)
  const sum = (f) => rows.reduce((s, r) => s + r[f], 0)
  const overall = Math.round((sum('cor') / sum('chk')) * 100)
  const card = (t, v, s, c) => (
    <div className="card kpi" style={{ gap: 6 }}><span className="t13 muted">{t}</span><span style={{ fontSize: 30, fontWeight: 700, color: c }}>{v}</span><span className="t13 muted">{s}</span></div>
  )

  return (
    <>
      <header className="page-head">
        <div><h1>Accuracy</h1><p className="sub">How the model does on your own videos, from the checks people made in the player and the review queue. Each model version has its own numbers. Sample data shown.</p></div>
        <label className="field">Model<select value={model} onChange={(e) => setModel(e.target.value)}>{models.map((m) => <option key={m}>{m}</option>)}</select></label>
      </header>

      <section className="row" aria-label="Summary">
        {card('Correct share', overall + '%', `Of ${sum('chk')} boxes people checked`, 'var(--green)')}
        {card('Boxes checked', sum('chk'), 'From 3 videos')}
        {card('Wrong boxes', sum('wrong'), 'Model drew it, people said no', 'var(--red)')}
        {card('Missed', sum('miss'), 'People drew it, model found nothing', 'var(--red)')}
      </section>

      <section className="card flush">
        <div className="between" style={{ padding: '18px 16px 14px', alignItems: 'center' }}>
          <h2>By label</h2>
          <div className="seg" role="group" aria-label="Sort">
            <button className={sort === 'label' ? 'on' : ''} onClick={() => setSort('label')}>By label</button>
            <button className={sort === 'worst' ? 'on' : ''} onClick={() => setSort('worst')}>Weakest first</button>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead><tr><th style={{ width: '28%' }}>Label</th><th className="right" style={{ width: '10%' }}>Checked</th><th className="right" style={{ width: '10%' }}>Correct</th><th className="right" style={{ width: '10%' }}>Wrong</th><th className="right" style={{ width: '10%' }}>Missed</th><th style={{ width: '32%' }}>Correct share</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const c = r.pct >= 80 ? 'var(--green)' : r.pct >= 60 ? '#D97706' : '#DC2626'
                return (
                  <tr key={r.k}>
                    <th scope="row" style={{ fontWeight: 500 }}><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="sq" style={{ borderColor: LABELS[r.k].color }} />{LABELS[r.k].name}{r.pct < 60 && <span className="chip" style={{ color: 'var(--red)', background: 'var(--red-soft)', fontSize: 11 }}>Weak</span>}</span></th>
                    <td className="right">{r.chk}</td><td className="right">{r.cor}</td><td className="right">{r.wrong}</td><td className="right">{r.miss}</td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="bar" style={{ flex: 1, height: 8 }}><div style={{ width: r.pct + '%', background: c }} /></div><span style={{ width: 40, textAlign: 'right', fontWeight: 600 }}>{r.pct}%</span></div></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="t13 muted" style={{ padding: '12px 16px', borderTop: '1px solid var(--line-2)' }}>Green 80% and up · amber 60–79% · red under 60%</p>
      </section>

      <section className="card dark" style={{ gap: 10 }}>
        <h2 style={{ color: '#fff' }}>Where the model struggles</h2>
        <p className="t14" style={{ lineHeight: 1.6, color: '#B9C2C9' }}>Masks worn under the nose or on the chin, missing masks, and missing hairnets (black hairnets are hard to see on camera). Reviewing boxes with these labels helps the next model most.</p>
        <Link to="/review" className="t14" style={{ color: '#7FD3BC', fontWeight: 600 }}>Review these boxes</Link>
      </section>
    </>
  )
}
