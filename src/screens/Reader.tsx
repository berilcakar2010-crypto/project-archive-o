import { useEffect, useState } from 'react'
import type { Ctx } from '../App'
import { setMark } from '../lib/api'
import Evidence from '../components/Evidence'
import { statusOf } from '../components/FileRow'
import { clock, stamp } from '../lib/ui'

export default function Reader({ id, data, me, now, go, reload }: { id: string } & Ctx) {
  const l = data.letters.find(x => x.id === id)
  const mark = data.marks.find(m => m.letter_id === id)
  const [error, setError] = useState('')
  useEffect(() => {
    if (l && l.sender_id !== me && !mark?.read_at) setMark(id, me, { read_at: new Date().toISOString() }).then(reload).catch(() => {})
  }, [!!l])
  if (!l || l.status === 'draft') return <main><p className="empty">FILE NOT AVAILABLE.</p><button onClick={() => go('')}>← CONTROL STATION</button></main>
  const status = statusOf(l, me, now)
  const left = Math.min(30 * 60_000, new Date(l.available_at!).getTime() - now)
  return (
    <main>
      <button className="link" onClick={() => history.back()}>← RETURN TO CABINET</button>
      {status === 'IN TRANSIT' && <div className="console transit" role="timer">TRANSMISSION STATUS: ACTIVE<br />TIME UNTIL DELIVERY: <b>{clock(left)}</b></div>}
      {status === 'DELIVERED' && <div className="console transit">TRANSMISSION COMPLETE<br />DOCUMENT RECEIVED</div>}
      <article className="paper dossier">
        <span className="stamp">PERSONAL</span>
        <dl className="meta">
          <dt>FILE NO</dt><dd>{l.doc_no}</dd>
          <dt>CLASSIFICATION</dt><dd>PERSONAL</dd>
          <dt>ORIGIN</dt><dd>{l.sender_name}</dd>
          <dt>DESTINATION</dt><dd>ALL CLEARED OPERATORS</dd>
          <dt>STATUS</dt><dd>{status}</dd>
          <dt>CREATED</dt><dd>{stamp(l.created_at)}</dd>
          <dt>SEALED</dt><dd>{stamp(l.sent_at!)}</dd>
          <dt>DELIVERY</dt><dd>{stamp(l.available_at!)}</dd>
        </dl>
        <h2>{l.title || '(UNTITLED DOCUMENT)'}</h2>
        {l.subject && <p className="subject">RE: {l.subject}</p>}
        <div className="body">{l.body}</div>
      </article>
      <Evidence items={data.attachments.filter(a => a.letter_id === id)} />
      <div className="toolbar">
        <button onClick={() => setMark(id, me, { archived: !mark?.archived }).then(reload).catch(e => setError(e.message))}>
          {mark?.archived ? 'RETURN FROM CLASSIFIED ARCHIVE' : 'MOVE TO CLASSIFIED ARCHIVE'}
        </button>
        {l.sender_id !== me && <button onClick={() => go(`compose/${crypto.randomUUID()}`)}>COMPOSE REPLY</button>}
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
    </main>
  )
}
