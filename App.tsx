import { useCallback, useEffect, useRef, useState } from 'react'
import Gate from './screens/Gate'
import Station from './screens/Station'
import Registry from './screens/Registry'
import Compose from './screens/Compose'
import Reader from './screens/Reader'
import { sb } from './lib/supabase'
import { Data, loadAll } from './lib/api'
import { click, day, setSound, soundOn } from './lib/ui'

const session = { get: () => { try { return sessionStorage.getItem('pa.open') === '1' } catch { return false } }, set: (v: boolean) => { try { sessionStorage.setItem('pa.open', v ? '1' : '0') } catch { /* ignore */ } } }

export default function App() {
  const [open, setOpen] = useState(session.get)
  const enter = useCallback(() => { session.set(true); location.hash = ''; setOpen(true) }, [])
  const leave = useCallback(() => { session.set(false); setOpen(false) }, [])
  return open ? <Archive onLock={leave} /> : <Gate onOpen={enter} />
}

export type Ctx = { data: Data; me: string; reload: () => Promise<void>; go: (to: string) => void; now: number }

function Archive({ onLock }: { onLock: () => void }) {
  const [me, setMe] = useState(''), [data, setData] = useState<Data | null>(null)
  const [route, setRoute] = useState(location.hash.slice(1))
  const [online, setOnline] = useState(true), [notice, setNotice] = useState('')
  const [tick, setTick] = useState(Date.now()), [sound, setSnd] = useState(soundOn)
  const known = useRef<Set<string> | null>(null)

  const reload = useCallback(async () => {
    try {
      const { data: s } = await sb.auth.getSession()
      if (!s.session) { onLock(); return }
      const uid = s.session.user.id
      const d = await loadAll()
      const incoming = d.letters.filter(l => l.status === 'sent' && l.sender_id !== uid)
      if (known.current && incoming.some(l => !known.current!.has(l.id))) { setNotice('NEW CORRESPONDENCE RECEIVED'); click(520, 180) }
      known.current = new Set(incoming.map(l => l.id))
      setMe(uid); setData(d); setOnline(true)
    } catch (e) {
      if ((e as Error).message === 'CLEARANCE_EXPIRED') onLock(); else setOnline(false)
    }
  }, [onLock])

  useEffect(() => {
    reload()
    const poll = setInterval(reload, 20000), sec = setInterval(() => setTick(Date.now()), 1000)
    const hash = () => { setRoute(location.hash.slice(1)); window.scrollTo(0, 0) }
    const wake = () => { if (!document.hidden) reload() }
    addEventListener('hashchange', hash); document.addEventListener('visibilitychange', wake)
    return () => { clearInterval(poll); clearInterval(sec); removeEventListener('hashchange', hash); document.removeEventListener('visibilitychange', wake) }
  }, [reload])

  async function lock() { await sb.rpc('revoke_clearance'); onLock() }

  if (!data) return <main className="gate"><p className="terminal">{online ? 'RETRIEVING INDEX…' : 'LINK FAILURE. RETRYING…'}<span className="cursor" /></p></main>
  const go = (to: string) => { click(); location.hash = to }
  const ctx: Ctx = { data, me, reload, go, now: tick + data.offset }
  const [page, arg] = route.split('/')
  const user = data.members.find(m => m.user_id === me)

  return (
    <div className="station">
      <header>
        <button className="brand" onClick={() => go('')}><strong>PROJECT ARCHIVE</strong><span>PERSONAL CORRESPONDENCE DIVISION</span></button>
        <dl>
          <div><dt>OPERATOR</dt><dd>{user?.display_name}</dd></div>
          <div><dt>DATE</dt><dd>{day(new Date(ctx.now).toISOString())}</dd></div>
          <div><dt>ARCHIVE REF</dt><dd>PA-DIV-02/{new Date(ctx.now).getFullYear()}</dd></div>
          <div><dt>LINK</dt><dd><i className={online ? 'lamp' : 'lamp off'} />{online ? 'ACTIVE' : 'LOST'}</dd></div>
          <div><dt>AUTH</dt><dd>VERIFIED</dd></div>
        </dl>
        <nav>
          <button onClick={() => { setSound(!sound); setSnd(!sound); click() }} aria-pressed={sound}>SOUND: {sound ? 'ON' : 'OFF'}</button>
          <button onClick={lock}>LOCK TERMINAL</button>
        </nav>
      </header>
      {notice && <button className="notice" role="status" onClick={() => { setNotice(''); go('list/incoming') }}>▮ {notice} — OPEN REGISTRY</button>}
      {page === 'compose' ? <Compose key={arg} id={arg} {...ctx} />
        : page === 'file' ? <Reader key={arg} id={arg} {...ctx} />
        : page === 'list' ? <Registry section={arg} {...ctx} />
        : <Station {...ctx} />}
    </div>
  )
}
