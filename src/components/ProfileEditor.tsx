import { useState } from 'react'
import { AvatarArt, ProfileAvatar, avatarFill } from './ProfileAvatar'
import {
  AVATAR_BACKGROUNDS,
  BACKGROUND_LABEL,
  NAME_MAX,
  OWL_MOODS,
  PAL_IDS,
  faceLabel,
  initialOf,
  sameFace,
  saveProfile,
  type AvatarFace,
  type Profile,
} from '../lib/profile'

// The picker, in two runs: the owl first since it is the site's own, then
// everyone else.
const SECTIONS: { title: string; faces: AvatarFace[] }[] = [
  { title: 'Owls', faces: [null, ...OWL_MOODS.map((mood) => ({ kind: 'owl' as const, mood }))] },
  { title: 'Friends', faces: PAL_IDS.map((id) => ({ kind: 'pal' as const, id })) },
]

function faceKey(face: AvatarFace): string {
  if (face === null) return 'initial'
  return face.kind === 'owl' ? `owl:${face.mood}` : `pal:${face.id}`
}

/**
 * Name, avatar and tile colour, edited in place inside the account menu.
 * Nothing is saved until Save, so a browse through the owls costs nothing and
 * Cancel really is cancel.
 */
export function ProfileEditor({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [draft, setDraft] = useState<Profile>(profile)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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
      <div role="radiogroup" aria-labelledby="avatar-face-label" className="mt-1 max-h-[240px] overflow-y-auto p-1.5">
        {SECTIONS.map((section) => (
          <div key={section.title} className="mb-2 last:mb-0">
            <p className="mb-1.5 text-[11px] font-medium text-muted">{section.title}</p>
            <div className="grid grid-cols-6 gap-1.5">
              {section.faces.map((face) => {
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
                    className={`press grid aspect-square place-items-center overflow-hidden rounded-xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand ${
                      chosen ? 'outline-2 outline-brand' : 'outline-none hover:brightness-105'
                    }`}
                    style={avatarFill(draft.background)}
                  >
                    {face ? (
                      <AvatarArt face={face} size={40} />
                    ) : (
                      <span className="text-[16px] font-bold">{initialOf(draft.name || '?')}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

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

      {error && (
        <p role="alert" className="mt-3 text-[12px] font-medium text-hard">
          {error}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onDone} className="btn-outline press h-9 flex-1 text-[13px]">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-brand press h-9 flex-1 text-[13px] disabled:opacity-70">
          {saving ? 'Saving' : 'Save'}
        </button>
      </div>
    </form>
  )
}
