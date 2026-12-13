import { Link } from 'react-router-dom'
import { useStore, fmt } from '../data/store.jsx'
import { LABELS } from '../data/seed.js'
import { Icon } from '../components/ui.jsx'

export default function Review() {
  const { review, reviewed, answerReview, resetReview, videos, toast } = useStore()
  const total = review.length + reviewed
  const cur = review[0]
  const v = cur && videos.find((x) => x.id === cur.videoId)
  const answer = (text) => { answerReview(cur.id); toast(text) }
  const btn = (k) => (
    <button key={k} onClick={() => answer('Saved: ' + LABELS[k].name)}><span className="sq" style={{ borderColor: LABELS[k].color }} />{LABELS[k].name}</button>
  )

  return (
    <>
      <header className="page-head">
        <div><h1>Review queue</h1><p className="sub">Boxes the model was unsure of. Each answer goes into training the next model.</p></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 220 }}>
          <span className="t14" style={{ fontWeight: 600 }}>{cur ? `Box ${reviewed + 1} of ${total}` : `All ${total} checked`}</span>
          <div className="bar" style={{ height: 8, background: 'var(--line)' }}><div style={{ width: (total ? (reviewed / total) * 100 : 100) + '%', background: 'var(--purple)' }} /></div>
        </div>
      </header>

      {cur ? (
        <div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>
          <section className="card grow3" aria-label="Box to check" style={{ padding: 18, gap: 14 }}>
            <div className="video-box" style={{ borderRadius: 10, background: '#2C3238' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%', background: '#3A4148' }} />
              <div className="ov person" style={{ left: '34%', top: '8%', width: '30%', height: '88%', borderColor: 'rgba(255,255,255,.7)' }}><span className="tag">{cur.who}</span></div>
              <div className="ov" style={{ left: '42%', top: '12%', width: '14%', height: '16%', borderColor: '#8B5CF6', borderWidth: 3 }}><span className="tag" style={{ top: '100%', background: '#8B5CF6', fontSize: 12 }}>{cur.guess} · {cur.conf}%</span></div>
            </div>
            <div className="between t14"><span><strong>Model says:</strong> {cur.guess} ({cur.conf}% sure)</span><span className="muted">{v?.camera} · {v?.branch} · {fmt(cur.at)}</span></div>
            <Link className="btn sm" style={{ alignSelf: 'flex-start' }} to={`/videos/${cur.videoId}?t=${Math.max(0, cur.at - 1)}`}>Watch around it</Link>
          </section>

          <section className="card" style={{ flex: '2 1 340px', padding: 18, gap: 14 }}>
            <h2>What is really in the box?</h2>
            <span className="section-label">Worn correctly</span>
            <div className="label-grid">{['cap', 'chefHat', 'glove', 'hairnet', 'mask'].map(btn)}</div>
            <span className="section-label">Needs attention</span>
            <div className="label-grid">{['maskWrong', 'noGlove', 'noHairnet', 'noMask'].map(btn)}</div>
            <div style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--line-2)', paddingTop: 14 }}>
              <button className="btn" style={{ flex: 1 }} onClick={() => answer('Saved: nothing there')}>Nothing there</button>
              <button className="btn" style={{ flex: 1, background: '#F4F6F7', borderColor: '#F4F6F7' }} onClick={() => answer('Skipped')}>Skip</button>
            </div>
          </section>
        </div>
      ) : (
        <section className="card" style={{ padding: '48px 24px', alignItems: 'center', textAlign: 'center', gap: 12 }}>
          <Icon name="check" size={48} style={{ color: 'var(--green)' }} />
          <h2 style={{ fontSize: 22, fontWeight: 700 }}>All caught up</h2>
          <p className="muted" style={{ fontSize: 15, maxWidth: 420 }}>You checked {total} boxes. They will be used the next time the model is trained.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn" onClick={resetReview}>Start again (demo)</button>
            <Link className="btn primary" to="/accuracy">See accuracy</Link>
          </div>
        </section>
      )}
    </>
  )
}
