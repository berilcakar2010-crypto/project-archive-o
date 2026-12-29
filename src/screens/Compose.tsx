import { useEffect, useRef, useState } from 'react'
import type { Ctx } from '../App'
import { ACCEPT, Draft, discardDraft, removeAttachment, saveDraft, sendLetter, upload } from '../lib/api'
import Evidence from '../components/Evidence'
import Recorder from '../components/Recorder'
import { click } from '../lib/ui'

export default function Compose({ id, data, me, reload, go }: { id: string } & Ctx) {
  const existing = data.letters.find(l => l.id === id)
  const [d, setD] = useState<Draft>(() => existing
    ? { title: existing.title, subject: existing.subject, body: existing.body }
    : { title: '', subject: '', body: '' })
  const [state, setState] = useState<'edit' | 'preview' | 'sent'>('edit')
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  const saved = useRef(!!existing), dirty = useRef(false), queue = useRef(Promise.resolve())
  const latest = useRef(d); latest.current = d
  const atts = data.attachments.filter(a => a.letter_id === id)

  // saves are queued so that two of them can never both try to create the draft
  const save = () => {
    const run = queue.current.then(async () => {
      const snapshot = latest.current
      await saveDraft(id, saved.current, snapshot)
      saved.current = true
      if (snapshot === latest.current) dirty.current = false
      setNote('DRAFT FILED')
    })
    queue.current = run.catch(() => {})
    return run
  }
  useEffect(() => {
    if (!dirty.current || busy || state !== 'edit') return
    const t = setTimeout(() => save().catch(e => setNote(`NOT SAVED: ${e.message}`)), 1500)
    return () => clearTimeout(t)
  }, [d, busy, state])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault() }
    addEventListener('beforeunload', warn)
    return () => { removeEventListener('beforeunload', warn); if (dirty.current) save().then(reload).catch(() => {}) }
  }, [])

  const set = (k: keyof Draft, v: string) => { dirty.current = true; setNote(''); setD(p => ({ ...p, [k]: v })) }
  async function run(fn: () => Promise<void>) {
    setBusy(true); setNote('')
    try { await fn() } catch (e) { setNote((e as Error).message) } finally { await reload(); setBusy(false) }
  }
  const attach = (files: File[], seconds?: number) => run(async () => {
    await save()
    for (const f of files) await upload(me, id, f, seconds)
  })
  const transmit = () => run(async () => { await save(); await sendLetter(id); dirty.current = false; click(90, 250); setState('sent') })

  if (state === 'sent') return (
    <main className="confirm">
      <span className="stamp big">SEALED</span>
      <h2>DOCUMENT SEALED<br />TRANSMISSION INITIATED</h2>
      <p>YOUR DOCUMENT HAS ENTERED THE ARCHIVAL TRANSMISSION SYSTEM.</p>
      <p>ESTIMATED ARRIVAL: 30 MINUTES. YOU MAY CLOSE THIS TERMINAL.</p>
      <button className="mech" onClick={() => go(`file/${id}`)}>VIEW TRANSMISSION STATUS</button>
    </main>
  )
  if (existing && existing.status !== 'draft') return <main><p className="empty">THIS DOCUMENT IS ALREADY SEALED.</p><button onClick={() => go(`file/${id}`)}>OPEN FILE</button></main>

  if (state === 'preview') return (
    <main>
      <article className="paper cover">
        <span className="stamp">PERSONAL</span>
        <p>PROJECT ARCHIVE — COVER SHEET</p>
        <h2>{d.title || '(UNTITLED DOCUMENT)'}</h2>
        <dl className="meta">
          <dt>SUBJECT</dt><dd>{d.subject || '—'}</dd>
          <dt>DESTINATION</dt><dd>ALL CLEARED OPERATORS</dd>
          <dt>LENGTH</dt><dd>{d.body.length} CHARACTERS</dd>
          <dt>ENCLOSURES</dt><dd>{atts.length}</dd>
        </dl>
        <div className="body">{d.body}</div>
      </article>
      <p className="warn">A sealed document cannot be edited or recalled.</p>
      <div className="toolbar">
        <button disabled={busy} onClick={() => setState('edit')}>← CONTINUE EDITING</button>
        <button className="mech" disabled={busy} onClick={transmit}>{busy ? 'TRANSMITTING…' : 'SEAL DOCUMENT & TRANSMIT'}</button>
      </div>
      {note && <p className="alert" role="alert">{note}</p>}
    </main>
  )

  return (
    <main>
      <button className="link" onClick={() => go('')}>← CONTROL STATION</button>
      <h2>NEW DOCUMENT — COMPOSITION MODE</h2>
      <div className="paper">
        <label>DOCUMENT TITLE<input maxLength={120} value={d.title} onChange={e => set('title', e.target.value)} /></label>
        <label>SUBJECT<input maxLength={200} value={d.subject} onChange={e => set('subject', e.target.value)} /></label>
        <label>DOCUMENT CONTENT<textarea rows={16} maxLength={50000} value={d.body} onChange={e => set('body', e.target.value)} placeholder="Begin typing…" /></label>
        <p className="count">{d.body.length} / 50000 CHARACTERS</p>
      </div>
      <div className="toolbar">
        <label className="file">+ ATTACH PHOTOGRAPH / AUDIO<input type="file" multiple accept={ACCEPT} disabled={busy}
          onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) attach(f) }} /></label>
        <Recorder onDone={(f, s) => attach([f], s)} onError={setNote} />
      </div>
      <Evidence items={atts} onRemove={a => run(() => removeAttachment(a))} />
      <div className="toolbar">
        <button disabled={busy} onClick={() => run(save)}>SAVE DRAFT</button>
        <button disabled={busy} onClick={() => { if (confirm('Permanently discard this draft and its attachments?')) run(async () => { await queue.current; if (saved.current) await discardDraft(id, atts); dirty.current = false; go('') }) }}>DISCARD</button>
        <button className="mech" disabled={busy || (!d.body.trim() && !atts.length)} onClick={() => { click(); setState('preview') }}>PREPARE COVER SHEET →</button>
      </div>
      <p role="status" className="status">{busy ? 'PROCESSING…' : note}</p>
    </main>
  )
}
