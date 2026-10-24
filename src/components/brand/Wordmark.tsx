/**
 * The brand lockup for the app's own chrome: the owl logo with "Arena.vie"
 * beside it, the same lockup the landing page uses.
 *
 * The name is set in Bricolage Grotesque at its heaviest, tracked tight,
 * because the owl is drawn the same way: flat, bold and angular. ".vie" takes
 * the owl's royal blue and the dot takes its amber eyes.
 *
 * The image is decorative because the name is right next to it. Wrap the
 * lockup in a link with `wordmark-link` and an accessible name; the owl tips
 * its head on hover.
 */
export function Wordmark({ size = 'sm', className = '' }: { size?: 'sm' | 'lg'; className?: string }) {
  return (
    <span className={`wordmark wm-${size} ${className}`}>
      <img src="/brand/owl-128.webp" alt="" width={64} height={64} className="wm-owl" decoding="async" />
      <span>
        Arena<span className="wm-dot">.</span>
        <span className="wm-vie">vie</span>
      </span>
    </span>
  )
}
