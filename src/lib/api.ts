import { sb } from './supabase'

export type Member = { user_id: string; display_name: string }
export type Attachment = { id: string; letter_id: string; kind: 'image' | 'audio'; path: string; filename: string; mime: string; size_bytes: number; duration_s: number | null; created_at: string }
export type Letter = { id: string; sender_id: string; sender_name: string | null; title: string; subject: string; body: string; status: 'draft' | 'sent'; doc_no: string | null; created_at: string; updated_at: string; sent_at: string | null; available_at: string | null }
export type Mark = { letter_id: string; user_id: string; read_at: string | null; archived: boolean }
export type Data = { members: Member[]; letters: Letter[]; attachments: Attachment[]; marks: Mark[]; offset: number }

const BUCKET = 'evidence'
const MAX = 20 * 1024 * 1024
const TYPES: Record<string, { kind: 'image' | 'audio'; ext: string }> = {
  'image/jpeg': { kind: 'image', ext: 'jpg' }, 'image/png': { kind: 'image', ext: 'png' }, 'image/webp': { kind: 'image', ext: 'webp' },
  'audio/mpeg': { kind: 'audio', ext: 'mp3' }, 'audio/mp3': { kind: 'audio', ext: 'mp3' }, 'audio/wav': { kind: 'audio', ext: 'wav' },
  'audio/x-wav': { kind: 'audio', ext: 'wav' }, 'audio/mp4': { kind: 'audio', ext: 'm4a' }, 'audio/x-m4a': { kind: 'audio', ext: 'm4a' },
  'audio/aac': { kind: 'audio', ext: 'aac' }, 'audio/webm': { kind: 'audio', ext: 'webm' }, 'audio/ogg': { kind: 'audio', ext: 'ogg' }
}
export const ACCEPT = Object.keys(TYPES).join(',') + ',.m4a'

function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

export async function loadAll(): Promise<Data> {
  const t0 = Date.now()
  const now = must(await sb.rpc('server_now')) as string
  const offset = new Date(now).getTime() - (t0 + Date.now()) / 2
  if (!must(await sb.rpc('is_cleared'))) throw new Error('CLEARANCE_EXPIRED')
  const [m, l, a, k] = await Promise.all([
    sb.from('members').select('*'),
    sb.from('letters').select('*').order('created_at', { ascending: false }),
    sb.from('attachments').select('*').order('created_at'),
    sb.from('letter_marks').select('*')
  ])
  return { members: must(m) as Member[], letters: must(l) as Letter[], attachments: must(a) as Attachment[], marks: must(k) as Mark[], offset }
}

export type Draft = { title: string; subject: string; body: string }
export async function saveDraft(id: string, exists: boolean, d: Draft) {
  must(exists ? await sb.from('letters').update(d).eq('id', id) : await sb.from('letters').insert({ id, ...d }))
}
export async function sendLetter(id: string): Promise<Letter> {
  return must(await sb.rpc('send_letter', { lid: id })) as Letter
}

export async function upload(uid: string, letterId: string, file: File, duration?: number) {
  let mime = file.type.split(';')[0]
  if (!mime && /\.m4a$/i.test(file.name)) mime = 'audio/mp4'
  const t = TYPES[mime]
  if (!t) throw new Error(`${file.name}: file type not accepted`)
  if (file.size > MAX) throw new Error(`${file.name}: exceeds 20 MB`)
  if (!file.size) throw new Error(`${file.name}: file is empty`)
  const path = `${uid}/${letterId}/${crypto.randomUUID()}.${t.ext}`
  must(await sb.storage.from(BUCKET).upload(path, file, { contentType: mime }))
  const duration_s = duration ?? (t.kind === 'audio' ? await readDuration(file) : null)
  const row = await sb.from('attachments').insert({ letter_id: letterId, kind: t.kind, path, filename: file.name.slice(0, 200), mime, size_bytes: file.size, duration_s })
  if (row.error) { await sb.storage.from(BUCKET).remove([path]); throw new Error(row.error.message) }
}

function readDuration(file: File): Promise<number | null> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file), a = new Audio()
    const done = (v: number | null) => { URL.revokeObjectURL(url); resolve(v) }
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) ? a.duration : null)
    a.onerror = () => done(null)
    setTimeout(() => done(null), 4000)
    a.src = url
  })
}

export async function removeAttachment(a: Attachment) {
  must(await sb.storage.from(BUCKET).remove([a.path]))
  must(await sb.from('attachments').delete().eq('id', a.id))
}
export async function discardDraft(id: string, atts: Attachment[]) {
  for (const a of atts) await removeAttachment(a)
  must(await sb.from('letters').delete().eq('id', id))
}
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {}
  const rows = must(await sb.storage.from(BUCKET).createSignedUrls(paths, 3600)) as { path: string | null; signedUrl: string }[]
  return Object.fromEntries(rows.filter(r => r.path && r.signedUrl).map(r => [r.path!, r.signedUrl]))
}
export async function setMark(letterId: string, userId: string, patch: Partial<Pick<Mark, 'read_at' | 'archived'>>) {
  must(await sb.from('letter_marks').upsert({ letter_id: letterId, user_id: userId, ...patch }, { onConflict: 'letter_id,user_id' }))
}
