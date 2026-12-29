import type { Ctx } from '../App'
import type { Letter } from '../lib/api'
import { statusOf } from '../components/FileRow'

export const SECTIONS: Record<string, { title: string; note: string; pick: (l: Letter, c: Ctx) => boolean }> = {
  incoming: { title: 'INCOMING FILES', note: 'Received documents', pick: (l, c) => l.status === 'sent' && l.sender_id !== c.me && !c.data.marks.find(m => m.letter_id === l.id)?.archived },
  outgoing: { title: 'OUTGOING FILES', note: 'Transmitted documents', pick: (l, c) => l.sender_id === c.me && l.status === 'sent' },
  pending: { title: 'PENDING TRANSMISSIONS', note: 'Within the 30-minute protocol', pick: (l, c) => statusOf(l, c.me, c.now) === 'IN TRANSIT' },
  records: { title: 'ARCHIVE RECORDS', note: 'Complete correspondence history', pick: l => l.status === 'sent' },
  drafts: { title: 'DRAFTS', note: 'Unsealed documents', pick: (l, c) => l.status === 'draft' && l.sender_id === c.me },
  classified: { title: 'CLASSIFIED ARCHIVE', note: 'Files you have shelved', pick: (l, c) => !!c.data.marks.find(m => m.letter_id === l.id)?.archived }
}
