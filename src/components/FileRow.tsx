import type { Ctx } from '../App'
import type { Letter } from '../lib/api'
import { clock, day } from '../lib/ui'

export function statusOf(l: Letter, me: string, now: number) {
  if (l.status === 'draft') return 'DRAFT'
  if (l.sender_id === me) return new Date(l.available_at!).getTime() > now ? 'IN TRANSIT' : 'DELIVERED'
  return 'RECEIVED'
}

export default function FileRow({ l, data, me, now, go }: { l: Letter } & Ctx) {
  const from = l.sender_name ?? data.members.find(m => m.user_id === l.sender_id)?.display_name ?? '—'
  const status = statusOf(l, me, now)
  const n = data.attachments.filter(a => a.letter_id === l.id).length
  const unread = status === 'RECEIVED' && !data.marks.find(m => m.letter_id === l.id)?.read_at
  return (
    <li>
      <button className={unread ? 'row unread' : 'row'} onClick={() => go(l.status === 'draft' ? `compose/${l.id}` : `file/${l.id}`)}>
        <span className="no">{l.doc_no ?? 'UNFILED'}</span>
        <span className="title">{l.title || '(UNTITLED DOCUMENT)'}<small>FROM {from}{n ? ` · ${n} ATTACHMENT${n > 1 ? 'S' : ''}` : ''}</small></span>
        <span className="date">{day(l.sent_at ?? l.updated_at)}</span>
        <span className={`tag ${status === 'IN TRANSIT' ? 'hot' : ''}`}>{status === 'IN TRANSIT' ? `${status} ${clock(Math.min(30 * 60_000, new Date(l.available_at!).getTime() - now))}` : unread ? 'NEW' : status}</span>
      </button>
    </li>
  )
}
