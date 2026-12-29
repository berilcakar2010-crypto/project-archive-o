import { useState } from 'react'
import type { Ctx } from '../App'
import FileRow from '../components/FileRow'
import { SECTIONS } from './sections'
import { retrieveRandom } from './Station'
import { day } from '../lib/ui'

export default function Registry({ section, ...c }: { section: string } & Ctx) {
  const s = SECTIONS[section] ?? SECTIONS.records
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const at = (l: { sent_at: string | null; updated_at: string }) => l.sent_at ?? l.updated_at
  const rows = c.data.letters.filter(l => s.pick(l, c))
    .filter(l => !needle || [l.title, l.doc_no ?? '', day(at(l)), at(l).slice(0, 10)].some(v => v.toLowerCase().includes(needle)))
    .sort((a, b) => at(b).localeCompare(at(a)))
  const months = [...new Set(rows.map(l => day(at(l)).slice(0, 7)))]
  return (
    <main>
      <button className="link" onClick={() => c.go('')}>← CONTROL STATION</button>
      <h2>{s.title}</h2>
      <nav className="toolbar">{Object.entries(SECTIONS).map(([k, v]) => <button key={k} aria-current={k === section} onClick={() => c.go(`list/${k}`)}>{v.title}</button>)}</nav>
      <div className="search">
        <input aria-label="Search documents" placeholder="SEARCH: TITLE / FILE NO / DATE (2026-12-30)" value={q} onChange={e => setQ(e.target.value)} />
        <button onClick={() => retrieveRandom(c)}>RANDOM FILE</button>
      </div>
      {!rows.length && <p className="empty">NO MATCHING FILES IN THIS DRAWER.</p>}
      {months.map(m => (
        <section key={m}>
          <h3>PERIOD {m}</h3>
          <ul className="files">{rows.filter(l => day(at(l)).startsWith(m)).map(l => <FileRow key={l.id} l={l} {...c} />)}</ul>
        </section>
      ))}
    </main>
  )
}
