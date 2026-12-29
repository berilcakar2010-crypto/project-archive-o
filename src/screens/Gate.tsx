import { FormEvent, useEffect, useState } from 'react'
import { configured, sb } from '../lib/supabase'
import { click } from '../lib/ui'

const BOOT = ['OPENING SECURE LINE .............. OK', 'ACCESS CODE ...................... OK', 'MOUNTING FILE CABINETS ........... OK', 'ACCESS GRANTED']

export default function Gate({ onOpen }: { onOpen: () => void }) {
  const [name, setName] = useState(() => { try { return localStorage.getItem('pa.name') ?? '' } catch { return '' } })
  const [code, setCode] = useState('')
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [step, setStep] = useState(-1)

  useEffect(() => {
    if (step < 0) return
    if (step >= BOOT.length) { onOpen(); return }
    click(300 + step * 90)
    const t = setTimeout(() => setStep(step + 1), matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 380)
    return () => clearTimeout(t)
  }, [step, onOpen])

  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy) return
    setBusy(true); setError(''); click()
    try {
      // an invisible per-device session; it grants nothing until the password is accepted
      if (!(await sb.auth.getSession()).data.session && (await sb.auth.signInAnonymously()).error) { setError('LINK FAILURE. CHECK CONNECTION.'); return }
      const { data, error } = await sb.rpc('verify_access_code', { code, name })
      setCode('')
      if (error) { setError('LINK FAILURE. CHECK CONNECTION.'); return }
      if (data === 'granted') { try { localStorage.setItem('pa.name', name) } catch { /* private mode */ } setStep(0); return }
      setError(data === 'locked' ? 'ACCESS DENIED. TERMINAL LOCKED FOR 15 MINUTES.' : 'ACCESS DENIED')
    } catch { setError('LINK FAILURE. CHECK CONNECTION.') } finally { setBusy(false) }
  }

  return (
    <main className="gate">
      <div className="terminal">
        <p className="sys">SYS/PA-TERM 07 · LINE 1200 · CLASS. PERSONAL</p>
        <span className="stamp">CONFIDENTIAL</span>
        <h1>PROJECT ARCHIVE</h1>
        <p className="sub">RESTRICTED ACCESS TERMINAL</p>
        {!configured ? (
          <p className="alert">TERMINAL NOT CONFIGURED. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see README).</p>
        ) : step >= 0 ? (
          <div className="boot" role="status">{BOOT.slice(0, step + 1).map(l => <p key={l} className={l === 'ACCESS GRANTED' ? 'granted' : ''}>{l}</p>)}<span className="cursor" /></div>
        ) : (
          <form onSubmit={submit}>
            <p>IDENTITY VERIFICATION REQUIRED<span className="cursor" /></p>
            <label>OPERATOR CODE NAME<input required maxLength={40} autoComplete="nickname" value={name} onChange={e => setName(e.target.value)} /></label>
            <label>ENTER ACCESS CODE:<input type="password" required autoComplete="off" value={code} onChange={e => setCode(e.target.value)} /></label>
            <button className="mech" disabled={busy}>{busy ? 'CHECKING…' : 'AUTHENTICATE ACCESS'}</button>
            {error && <p className="alert" role="alert">{error}</p>}
          </form>
        )}
        <footer>AUTHORIZED PERSONNEL ONLY<br />PERSONAL CORRESPONDENCE DIVISION<br />SYSTEM VERSION 1.0</footer>
      </div>
    </main>
  )
}
