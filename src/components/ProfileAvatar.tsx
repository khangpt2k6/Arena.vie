import { Owl } from './Owl'
import { initialOf, type AvatarBackground, type AvatarFace, type Profile } from '../lib/profile'

const TOKEN: Record<AvatarBackground, string> = {
  brand: 'var(--color-brand)',
  night: 'var(--color-night-2)',
  amber: 'var(--color-amber)',
  easy: 'var(--color-easy)',
  violet: 'var(--color-accent-2)',
  rose: 'var(--color-hard)',
}

/**
 * The tile for a background choice. Most are the tone mixed into the surface,
 * so they sit on either theme. Night is the exception: mixed into the dark
 * surface it would vanish, so it is a solid navy lifted with a little brand
 * blue (lighter in the dark theme), and its initial is white.
 */
export function avatarFill(background: AvatarBackground): { background: string; boxShadow: string; color: string } {
  const tone = TOKEN[background]
  if (background === 'night') {
    return {
      background: `color-mix(in srgb, ${tone} 60%, var(--color-brand))`,
      boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / 0.12)',
      color: '#ffffff',
    }
  }
  return {
    background: `color-mix(in srgb, ${tone} 30%, var(--color-surface))`,
    boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${tone} 55%, transparent)`,
    color: 'var(--color-ink)',
  }
}

/**
 * A face for an avatar tile. Drawn a little larger than the tile and pushed
 * down, then clipped by the tile, so the face fills it instead of floating
 * small inside it.
 */
export function AvatarArt({ face, size }: { face: Exclude<AvatarFace, null>; size: number }) {
  if (face.kind === 'owl') {
    return <Owl mood={face.mood} size={size} motion="none" eager className="mt-[18%] max-w-none" />
  }
  return (
    <img
      src={`/avatars/${face.id}.webp`}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      decoding="async"
      className="mt-[18%] max-w-none"
      style={{ width: size, height: size }}
    />
  )
}

/** The user's avatar: their chosen face or their initial, on their tile colour. */
export function ProfileAvatar({ profile, size }: { profile: Profile; size: number }) {
  return (
    <span
      aria-hidden="true"
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full font-bold"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.46), ...avatarFill(profile.background) }}
    >
      {profile.face ? (
        <AvatarArt face={profile.face} size={Math.round(size * 1.18)} />
      ) : (
        initialOf(profile.name)
      )}
    </span>
  )
}
