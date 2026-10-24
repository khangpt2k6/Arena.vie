import { useRef, useState } from 'react'
import { AvatarArt, ProfileAvatar, avatarFill, fillsTile } from './ProfileAvatar'
import { uploadAvatar } from '../lib/avatarUpload'
import {
  AVATAR_BACKGROUNDS,
  BACKGROUND_LABEL,
  NAME_MAX,
  OWL_PICKS,
  PAL_IDS,
  PORTRAIT_IDS,
  faceLabel,
  initialOf,
  sameFace,
  saveProfile,
  type AvatarFace,
  type Profile,
} from '../lib/profile'

// Portraits lead because they read best at avatar size. The owl, the site's
// mascot everywhere else, gets a short row at the end.
const SECTIONS: { title: string; faces: AvatarFace[] }[] = [
  { title: 'Portraits', faces: PORTRAIT_IDS.map((id) => ({ kind: 'portrait' as const, id })) },
  { title: 'Friends', faces: PAL_IDS.map((id) => ({ kind: 'pal' as const, id })) },
  { title: 'Owls', faces: OWL_PICKS.map((mood) => ({ kind: 'owl' as const, mood })) },
]

function faceKey(face: AvatarFace): string {
  if (face === null) return 'initial'
  if (face.kind === 'owl') return `owl:${face.mood}`
  if (face.kind === 'upload') return 'upload'
  return `${face.kind}:${face.id}`
}

const TILE =
  'press grid aspect-square place-items-center overflow-hidden rounded-xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand'


/**
 * Name, avatar and tile colour, edited in place inside the account menu.
 * Nothing is saved until Save, so a browse through the owls costs nothing and
 * Cancel really is cancel.
 */
export function ProfileEditor({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [draft, setDraft] = useState<Profile>(profile)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  // The photo uploaded this session or the one already saved, so switching to
  // a portrait and back does not lose it.
  const [photo, setPhoto] = useState<AvatarFace>(profile.face?.kind === 'upload' ? profile.face : null)

  const pick = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setError('')
    const result = await uploadAvatar(file)
    setUploading(false)
    if (!result.ok) {
      setError(result.message)
      return
    }
    const face: AvatarFace = { kind: 'upload', url: result.url }
    setPhoto(face)
    setDraft((current) => ({ ...current, face }))
  }

  const tile = (face: AvatarFace) => {
    const chosen = sameFace(draft.face, face)
    const label = faceLabel(face)
    return (
      <button
        key={faceKey(face)}
        type="button"
        role="radio"
        aria-checked={chosen}
        aria-label={label}
        title={label}
        onClick={() => setDraft({ ...draft, face })}
        // An outline, not a ring: the tile's inline box-shadow would paint over a ring.
        className={`${TILE} ${chosen ? 'outline-2 outline-brand' : 'outline-none hover:brightness-105'}`}
        style={fillsTile(face) ? undefined : avatarFill(draft.background)}
      >
        {face ? <AvatarArt face={face} size={40} /> : <span className="text-[16px] font-bold">{initialOf(draft.name || '?')}</span>}
      </button>
    )
  }

  const save = async () => {
    if (!draft.name.trim()) {
      setError('Pick a name first.')
      return
    }
    setSaving(true)
    setError('')
    const result = await saveProfile(draft)
    setSaving(false)
    if (result.ok) onDone()
    else setError(result.message)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <div className="flex items-center gap-3">
        <ProfileAvatar profile={draft} size={52} />
        <label className="min-w-0 flex-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Display name</span>
          <input
            value={draft.name}
            maxLength={NAME_MAX}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            className="mt-1 h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[14px] font-semibold text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-ring"
            autoComplete="nickname"
          />
        </label>
      </div>

      <p id="avatar-face-label" className="mt-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        Avatar
      </p>
      <div role="radiogroup" aria-labelledby="avatar-face-label" className="mt-1 max-h-[260px] overflow-y-auto p-1.5">
        <div className="mb-2">
          <p className="mb-1.5 text-[11px] font-medium text-muted">Yours</p>
          <div className="grid grid-cols-6 gap-1.5">
            <button
              type="button"
              onClick={() => picker.current?.click()}
              disabled={uploading}
              aria-label="Upload a picture from this device"
              title="Upload a picture"
              className={`${TILE} border border-dashed border-line-strong bg-surface-alt text-muted outline-none hover:border-brand hover:text-brand disabled:opacity-60`}
            >
              {uploading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              ) : (
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M8 10.5V3M5 5.8 8 3l3 2.8M2.8 10.5v1.7c0 .6.5 1 1 1h8.4c.5 0 1-.4 1-1v-1.7" />
                </svg>
              )}
            </button>
            {photo && tile(photo)}
            {tile(null)}
          </div>
          <input
            ref={picker}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/heic"
            className="hidden"
            onChange={(event) => {
              void pick(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </div>
        {SECTIONS.map((section) => (
          <div key={section.title} className="mb-2 last:mb-0">
            <p className="mb-1.5 text-[11px] font-medium text-muted">{section.title}</p>
            <div className="grid grid-cols-6 gap-1.5">{section.faces.map(tile)}</div>
          </div>
        ))}
      </div>

      {/* A portrait or a photo fills the circle, so there is no tile colour to pick. */}
      {!fillsTile(draft.face) && (
        <>
      <p id="avatar-bg-label" className="mt-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        Colour
      </p>
      <div role="radiogroup" aria-labelledby="avatar-bg-label" className="mt-2 flex gap-2">
        {AVATAR_BACKGROUNDS.map((background) => {
          const chosen = draft.background === background
          return (
            <button
              key={background}
              type="button"
              role="radio"
              aria-checked={chosen}
              aria-label={BACKGROUND_LABEL[background]}
              title={BACKGROUND_LABEL[background]}
              onClick={() => setDraft({ ...draft, background })}
              className={`press h-7 w-7 rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand ${
                chosen ? 'outline-2 outline-brand' : 'outline-none'
              }`}
              style={avatarFill(background)}
            />
          )
        })}
      </div>
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 text-[12px] font-medium text-hard">
          {error}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onDone} className="btn-outline press h-9 flex-1 text-[13px]">
          Cancel
        </button>
        <button type="submit" disabled={saving || uploading} className="btn-brand press h-9 flex-1 text-[13px] disabled:opacity-70">
          {saving ? 'Saving' : 'Save'}
        </button>
      </div>
    </form>
  )
}
