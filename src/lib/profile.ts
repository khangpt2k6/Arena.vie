import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { MOOD_LABEL, type OwlMood } from '../components/Owl'

/*
 * The signed in user's profile: a display name and an avatar.
 *
 * Kept in Supabase's user_metadata rather than a table. It is cosmetic, only
 * its owner ever reads it, and it rides along on the session the app already
 * holds, so it follows the account to every machine with no migration and no
 * extra request. The flip side is that the user can write anything there, so
 * every read goes through `profileOf`, which falls back field by field.
 */

export const OWL_MOODS = Object.keys(MOOD_LABEL) as OwlMood[]

/*
 * The other avatars: a cast of animals and characters cut from their own
 * sheet (public/avatars). They exist for profiles only. Everywhere else on
 * the site the owl is the one character, so nothing outside the avatar picker
 * should reach for these.
 */
export const PAL_LABEL = {
  'fox-wink': 'Fox, winking',
  'fox-laptop': 'Fox at a laptop',
  'fox-thinking': 'Fox, thinking',
  'fox-cheer': 'Fox, cheering',
  'fox-music': 'Fox with headphones',
  'fox-checklist': 'Fox with a checklist',
  'panda-reading': 'Panda reading',
  'panda-music': 'Panda with headphones',
  'panda-idea': 'Panda with an idea',
  'panda-cheer': 'Panda, cheering',
  'panda-graduate': 'Panda in a graduation cap',
  'panda-love': 'Panda hugging a heart',
  'bunny-laptop': 'Bunny at a laptop',
  'bunny-thumbsup': 'Bunny giving a thumbs up',
  'bunny-reading': 'Bunny reading',
  'bunny-thinking': 'Bunny, thinking',
  'bunny-cheer': 'Bunny, cheering',
  'bunny-music': 'Bunny with headphones',
  'cat-laptop': 'Cat at a laptop',
  'cat-reading': 'Cat reading',
  'cat-thinking': 'Cat, thinking',
  'cat-cheer': 'Cat, cheering',
  'cat-checklist': 'Cat with a checklist',
  'cat-music': 'Cat with headphones',
  'raccoon-laptop': 'Raccoon at a laptop',
  'raccoon-search': 'Raccoon with a magnifying glass',
  'raccoon-thinking': 'Raccoon, thinking',
  'raccoon-cheer': 'Raccoon, cheering',
  'raccoon-cool': 'Raccoon in sunglasses',
  'raccoon-trophy': 'Raccoon with a trophy',
  'bear-coffee': 'Bear with a coffee',
  'bear-graduate': 'Bear in a graduation cap',
  'dragon-laptop': 'Dragon at a laptop',
  'penguin-music': 'Penguin with headphones',
  'robot-laptop': 'Robot at a laptop',
  wizard: 'Wizard',
  fairy: 'Fairy',
  coder: 'Coder with glasses',
} as const
export type PalId = keyof typeof PAL_LABEL
export const PAL_IDS = Object.keys(PAL_LABEL) as PalId[]

/** The tile behind the avatar. Tokens, so each one holds in both themes. */
export const AVATAR_BACKGROUNDS = ['brand', 'night', 'amber', 'easy', 'violet', 'rose'] as const
export type AvatarBackground = (typeof AVATAR_BACKGROUNDS)[number]

export const BACKGROUND_LABEL: Record<AvatarBackground, string> = {
  brand: 'Royal blue',
  night: 'Night',
  amber: 'Amber',
  easy: 'Teal',
  violet: 'Violet',
  rose: 'Rose',
}

/** `null` is the initial letter of the name, the default before any choice. */
export type AvatarFace = { kind: 'owl'; mood: OwlMood } | { kind: 'pal'; id: PalId } | null

export function sameFace(a: AvatarFace, b: AvatarFace): boolean {
  if (a === null || b === null) return a === b
  if (a.kind === 'owl') return b.kind === 'owl' && a.mood === b.mood
  return b.kind === 'pal' && a.id === b.id
}

export function faceLabel(face: AvatarFace): string {
  if (face === null) return 'Your initial'
  return face.kind === 'owl' ? MOOD_LABEL[face.mood] : PAL_LABEL[face.id]
}

export interface Profile {
  name: string
  face: AvatarFace
  background: AvatarBackground
}

export const NAME_MAX = 32

function isMood(value: unknown): value is OwlMood {
  return typeof value === 'string' && (OWL_MOODS as string[]).includes(value)
}

function isPal(value: unknown): value is PalId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PAL_LABEL, value)
}

function isBackground(value: unknown): value is AvatarBackground {
  return typeof value === 'string' && (AVATAR_BACKGROUNDS as readonly string[]).includes(value)
}

/** The part of the address before the @, the name until the user picks one. */
export function nameFromEmail(email: string | undefined): string {
  const local = (email ?? '').split('@')[0]
  return local.slice(0, NAME_MAX) || 'You'
}

export function profileOf(user: User): Profile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const name = typeof meta.display_name === 'string' ? meta.display_name.trim().slice(0, NAME_MAX) : ''
  return {
    name: name || nameFromEmail(user.email),
    face: isPal(meta.avatar_pal)
      ? { kind: 'pal', id: meta.avatar_pal }
      : isMood(meta.avatar_owl)
        ? { kind: 'owl', mood: meta.avatar_owl }
        : null,
    background: isBackground(meta.avatar_bg) ? meta.avatar_bg : 'brand',
  }
}

/** The letter an initial avatar shows. A name can start with a digit or an emoji. */
export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? '?'
  return first.toUpperCase()
}

export async function saveProfile(profile: Profile): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'This build has no Supabase credentials.' }
  const { error } = await supabase.auth.updateUser({
    data: {
      display_name: profile.name.trim().slice(0, NAME_MAX),
      // Two keys rather than one tagged value, so a profile saved before the
      // pals existed still reads back as the same owl.
      avatar_owl: profile.face?.kind === 'owl' ? profile.face.mood : null,
      avatar_pal: profile.face?.kind === 'pal' ? profile.face.id : null,
      avatar_bg: profile.background,
    },
  })
  if (error) return { ok: false, message: error.message }
  return { ok: true, message: '' }
}
