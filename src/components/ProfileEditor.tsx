import { useState } from 'react'
import { Owl, MOOD_LABEL } from './Owl'
import { ProfileAvatar, avatarFill } from './ProfileAvatar'
import {
  AVATAR_BACKGROUNDS,
  BACKGROUND_LABEL,
  NAME_MAX,
  OWL_MOODS,
  initialOf,
  saveProfile,
  type AvatarFace,
  type Profile,
} from '../lib/profile'

/**
 * Name, avatar and tile colour, edited in place inside the account menu.
 * Nothing is saved until Save, so a browse through the owls costs nothing and
 * Cancel really is cancel.
 */
export function ProfileEditor({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [draft, setDraft] = useState<Profile>(profile)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const faces: AvatarFace[] = [null, ...OWL_MOODS]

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
      <div
        role="radiogroup"
        aria-labelledby="avatar-face-label"
        className="mt-1 grid max-h-[220px] grid-cols-6 gap-1.5 overflow-y-auto p-1.5"
      >
        {faces.map((face) => {
          const chosen = draft.face === face
          return (
            <button
              key={face ?? 'initial'}
              type="button"
              role="radio"
              aria-checked={chosen}
              aria-label={face ? MOOD_LABEL[face] : 'Your initial'}
              title={face ? MOOD_LABEL[face] : 'Your initial'}
              onClick={() => setDraft({ ...draft, face })}
              // An outline, not a ring: the tile's inline box-shadow would paint over a ring.
              className={`press grid aspect-square place-items-center overflow-hidden rounded-xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand ${
                chosen ? 'outline-2 outline-brand' : 'outline-none hover:brightness-105'
              }`}
              style={avatarFill(draft.background)}
            >
              {face ? (
                <Owl mood={face} size={40} motion="none" className="mt-2.5 max-w-none" />
              ) : (
                <span className="text-[16px] font-bold">{initialOf(draft.name || '?')}</span>
              )}
            </button>
          )
        })}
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
