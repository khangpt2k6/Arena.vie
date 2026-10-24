import { supabase } from './supabase'

/*
 * A profile picture from the user's device.
 *
 * The file never goes up as it came: it is centre cropped to a square and
 * redrawn at 256px on a canvas first, so a 12 MB phone photo becomes a few
 * KB, its EXIF (location included) is left behind, and every avatar is the
 * same shape. It lands at `<user id>/avatar.webp` in the public avatars
 * bucket (migration 20261024020000), overwriting the last one, and the URL
 * carries a version so browsers drop the cached old picture.
 *
 * The upload happens when the file is picked, before Save. Cancel then
 * leaves the new file in the bucket but the profile unchanged, and the next
 * upload overwrites it, so nothing piles up.
 */

export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024
const SIZE = 256

type Result = { ok: true; url: string } | { ok: false; message: string }

async function squared(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no canvas')
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  bitmap.close()
  // Safari cannot encode webp and hands back a png instead. The bucket takes
  // both, and the upload names whichever type actually came out.
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode'))), 'image/webp', 0.88),
  )
}

export async function uploadAvatar(file: File): Promise<Result> {
  if (!supabase) return { ok: false, message: 'This build has no Supabase credentials.' }
  if (!file.type.startsWith('image/')) return { ok: false, message: 'Pick an image file.' }
  if (file.size > UPLOAD_MAX_BYTES) return { ok: false, message: 'That image is over 10 MB.' }

  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user || user.is_anonymous) return { ok: false, message: 'Sign in to upload a picture.' }

  let blob: Blob
  try {
    blob = await squared(file)
  } catch {
    return { ok: false, message: "Couldn't read that image. Try a JPG, PNG or WebP." }
  }

  const path = `${user.id}/avatar.webp`
  const bucket = supabase.storage.from('avatars')
  const { error } = await bucket.upload(path, blob, { upsert: true, contentType: blob.type, cacheControl: '3600' })
  if (error) return { ok: false, message: `Upload failed: ${error.message}` }
  return { ok: true, url: `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}` }
}
