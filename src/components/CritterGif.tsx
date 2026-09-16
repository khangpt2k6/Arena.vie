/**
 * A downloaded animation, placed where a screen would otherwise be blank.
 *
 * These are raster clips from Pixabay rather than drawings, which the duck and
 * the cat are not. See public/critters/CREDITS.md for where each one came from
 * and what was done to it. They are here because a real clip has movement that
 * hand keyframing a flat SVG does not, and the places they sit are places the
 * reader is already waiting.
 *
 * Two problems come with a raster that a drawn one never has, and both are
 * handled here rather than at each call site.
 *
 * A GIF cannot be stopped by the reduced motion block in index.css, so each
 * clip ships with a still frame beside it and a picture element picks between
 * them. Note that the pick happens once, at load, so turning the system
 * preference on with the tab already open leaves the clip running until a
 * reload.
 *
 * A GIF also cannot follow the theme. Colour art is fine against either
 * background, but a monochrome clip drawn in dark ink disappears on the dark
 * one. `mono` marks those, and the stylesheet inverts them under the dark
 * theme, which is safe precisely because there is no colour in them to ruin.
 */

export function CritterGif({
  name,
  alt,
  width,
  mono = false,
  className = '',
}: {
  /** File stem in public/critters, without an extension. */
  name: string
  /** Empty when the clip is decoration and the copy beside it already says it. */
  alt: string
  width: number
  mono?: boolean
  className?: string
}) {
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={`/critters/${name}.png`} />
      <img
        src={`/critters/${name}.gif`}
        alt={alt}
        width={width}
        loading="lazy"
        decoding="async"
        aria-hidden={alt === '' ? true : undefined}
        className={`critter-gif ${mono ? 'critter-gif-mono' : ''} ${className}`}
        style={{ width }}
      />
    </picture>
  )
}
