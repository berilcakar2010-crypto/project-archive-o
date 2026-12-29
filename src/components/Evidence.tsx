import { useEffect, useRef, useState } from 'react'
import { Attachment, signedUrls } from '../lib/api'
import { clock, pad } from '../lib/ui'

export default function Evidence({ items, onRemove }: { items: Attachment[]; onRemove?: (a: Attachment) => void }) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [view, setView] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const key = items.map(a => a.path).join('|')
  useEffect(() => { if (key) signedUrls(key.split('|')).then(setUrls).catch(() => setUrls({})) }, [key])
  const images = items.filter(a => a.kind === 'image')
  useEffect(() => { if (view !== null && !dialog.current?.open) dialog.current?.showModal() }, [view])
  const step = (d: number) => setView(v => (v! + d + images.length) % images.length)

  return (
    <div className="evidence">
      {items.map((a, i) => (
        <figure key={a.id} className={a.kind}>
          <figcaption>ATTACHMENT {pad(i + 1)} — {a.kind === 'image' ? 'PHOTOGRAPH' : 'AUDIO RECORDING'}<small>{a.filename} · {Math.ceil(a.size_bytes / 1024)} KB{a.duration_s ? ` · ${clock(a.duration_s * 1000)}` : ''}</small></figcaption>
          {a.kind === 'image'
            ? <button type="button" className="photo" onClick={() => setView(images.indexOf(a))}><img src={urls[a.path]} alt={a.filename} /></button>
            : <div className="deck"><span className="reel" /><audio controls preload="metadata" src={urls[a.path]} /><span className="reel" /></div>}
          {onRemove && <button type="button" className="link danger" onClick={() => onRemove(a)}>REMOVE</button>}
        </figure>
      ))}
      {view !== null && images[view] && (
        <dialog ref={dialog} className="viewer" onClose={() => setView(null)}
          onKeyDown={e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1) }}>
          <img src={urls[images[view].path]} alt={images[view].filename} />
          <div className="toolbar">
            <button type="button" onClick={() => step(-1)}>← PREV</button>
            <span>{view + 1} / {images.length}</span>
            <button type="button" onClick={() => step(1)}>NEXT →</button>
            <button type="button" onClick={() => dialog.current?.close()}>CLOSE</button>
          </div>
        </dialog>
      )}
    </div>
  )
}
