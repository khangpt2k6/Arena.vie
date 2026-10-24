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
export type AvatarFace = OwlMood | null

export interface Profile {
  name: string
  face: AvatarFace
  background: AvatarBackground
}

export const NAME_MAX = 32

function isMood(value: unknown): value is OwlMood {
  return typeof value === 'string' && (OWL_MOODS as string[]).includes(value)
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
    face: isMood(meta.avatar_owl) ? meta.avatar_owl : null,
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
      avatar_owl: profile.face,
      avatar_bg: profile.background,
    },
  })
  if (error) return { ok: false, message: error.message }
  return { ok: true, message: '' }
}
