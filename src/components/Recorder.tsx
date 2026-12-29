import { useEffect, useRef, useState } from 'react'
import { clock } from '../lib/ui'

export default function Recorder({ onDone, onError }: { onDone: (f: File, seconds: number) => void; onError: (m: string) => void }) {
  const rec = useRef<MediaRecorder | null>(null)
  const [on, setOn] = useState(false), [secs, setSecs] = useState(0)
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setSecs(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [on])
  useEffect(() => () => { const r = rec.current; if (r && r.state !== 'inactive') { r.onstop = null; r.stop(); r.stream.getTracks().forEach(t => t.stop()) } }, [])
  useEffect(() => { if (secs >= 300) rec.current?.stop() }, [secs])
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return null

  async function toggle() {
    if (on) { rec.current?.stop(); return }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream), parts: Blob[] = [], start = Date.now()
      r.ondataavailable = e => parts.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach(t => t.stop()); setOn(false)
        const type = r.mimeType.split(';')[0] || 'audio/webm'
        onDone(new File(parts, `recording-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.${type.split('/')[1]}`, { type }), (Date.now() - start) / 1000)
      }
      r.start(); rec.current = r; setSecs(0); setOn(true)
    } catch { onError('MICROPHONE ACCESS UNAVAILABLE') }
  }
  return <button type="button" className={on ? 'recording' : ''} onClick={toggle}>{on ? `■ STOP ${clock(secs * 1000)}` : '● RECORD AUDIO'}</button>
}
