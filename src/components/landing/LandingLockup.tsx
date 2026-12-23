/**
 * The owl logo with "Arena.vie" set beside it, for the landing page's header
 * and footer.
 *
 * The name is in the display face (Lilita One) in the page's ink, and ".vie"
 * takes the accent. Both follow the theme, so the same lockup works on the
 * white page and the dark one.
 *
 * The image is decorative (alt="") because the words are right next to it;
 * the link around the lockup carries the accessible name.
 */
export function LandingLockup({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span className="l-lockup" data-size={size}>
      <img src="/brand/owl-128.webp" alt="" width={64} height={64} className="l-lockup-owl" decoding="async" />
      <span className="l-wordmark">
        Arena<span className="l-wordmark-vie">.vie</span>
      </span>
    </span>
  )
}
