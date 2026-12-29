import type { Ctx } from '../App'
import FileRow from '../components/FileRow'
import { SECTIONS } from './sections'

export function retrieveRandom(c: Ctx) {
  const pool = c.data.letters.filter(l => l.status === 'sent')
  if (pool.length) c.go(`file/${pool[Math.floor(Math.random() * pool.length)].id}`)
}

export default function Station(c: Ctx) {
  const { data, go } = c
  const count = (k: string) => data.letters.filter(l => SECTIONS[k].pick(l, c)).length
  const sent = data.letters.filter(l => l.status === 'sent')
  const ids = new Set(sent.map(l => l.id))
  const kind = (k: string) => data.attachments.filter(a => a.kind === k && ids.has(a.letter_id)).length
  const longest = Math.max(0, ...sent.map(l => l.body.length))
  const drawers: [string, string, string][] = [['01', 'incoming', 'INCOMING FILES'], ['02', 'outgoing', 'OUTGOING FILES'], ['03', 'pending', 'PENDING TRANSMISSIONS'], ['04', 'records', 'ARCHIVE RECORDS']]
  const recent = sent.slice().sort((a, b) => b.sent_at!.localeCompare(a.sent_at!)).slice(0, 5)
  return (
    <main>
      <div className="cabinet">
        {drawers.map(([no, k, t]) => (
          <button key={k} className="folder" onClick={() => go(`list/${k}`)}>
            <span className="tab">{no}</span><strong>{t}</strong><small>{SECTIONS[k].note}</small><em>{String(count(k)).padStart(3, '0')}</em>
          </button>
        ))}
        <button className="folder new" onClick={() => go(`compose/${crypto.randomUUID()}`)}>
          <span className="tab">05</span><strong>COMPOSE NEW DOCUMENT</strong><small>Open the typewriter workstation</small>
        </button>
      </div>
      <div className="toolbar">
        <button onClick={() => go('list/drafts')}>DRAFTS [{count('drafts')}]</button>
        <button onClick={() => go('list/classified')}>CLASSIFIED ARCHIVE [{count('classified')}]</button>
        <button onClick={() => retrieveRandom(c)} disabled={!sent.length}>RANDOM FILE RETRIEVAL</button>
      </div>
      <div className="split">
        <section>
          <h2>RECENT CORRESPONDENCE</h2>
          {recent.length ? <ul className="files">{recent.map(l => <FileRow key={l.id} l={l} {...c} />)}</ul> : <p className="empty">NO FILES ON RECORD. THE FIRST DRAWER IS WAITING.</p>}
        </section>
        <aside className="console" aria-label="Archive statistics">
          <p>&gt; ARCHIVE STATISTICS</p>
          <p>DOCUMENTS EXCHANGED ... {sent.length}</p>
          <p>PHOTOGRAPHS ........... {kind('image')}</p>
          <p>AUDIO RECORDINGS ...... {kind('audio')}</p>
          <p>LONGEST DOCUMENT ...... {longest} CH</p>
          <p>LATEST ENTRY .......... {recent[0] ? recent[0].sent_at!.slice(0, 10) : 'NONE'}</p>
          <p>DELIVERY PROTOCOL ..... 30 MIN<span className="cursor" /></p>
        </aside>
      </div>
    </main>
  )
}
