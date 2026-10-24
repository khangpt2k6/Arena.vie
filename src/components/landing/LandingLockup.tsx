/**
 * The owl logo with "Arena.vie" set beside it, for the landing page's header
 * and footer.
 *
 * The name is in Bricolage Grotesque at its heaviest, tracked tight, because
 * the owl is drawn the same way: flat, bold and angular. ".vie" takes the
 * owl's royal blue and the dot takes its amber eyes. On a night band the
 * blue lifts to sky so it still reads.
 *
 * The image is decorative (alt="") because the words are right next to it;
 * the link around the lockup carries the accessible name.
 */
export function LandingLockup({
  tone = 'night',
  size = 'md',
}: {
  /** night on the dark bands, paper on the theme's own surface. */
  tone?: 'night' | 'paper'
  size?: 'md' | 'lg'
}) {
  return (
    <span className="l-lockup" data-tone={tone} data-size={size}>
      <img src="/brand/owl-128.webp" alt="" width={64} height={64} className="l-lockup-owl" decoding="async" />
      <span className="l-wordmark">
        Arena<span className="l-wordmark-dot">.</span>
        <span className="l-wordmark-vie">vie</span>
      </span>
    </span>
  )
}
