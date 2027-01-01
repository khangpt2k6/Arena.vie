/** Seven times the same is no list any more. Shorter than this it may be one. */
const LONG = 80

/**
 * Whether an answer has started to repeat itself. Small models do that, and
 * then go on until somebody stops them: "3920/100 = 3920/100 = 3920/100 = ".
 */
export function inCircles(text: string): boolean {
  const found = /([\s\S]{1,90}?)\1{6,}$/.exec(text.slice(-800))
  return found !== null && found[0].length >= LONG && /[a-z0-9]/i.test(found[1])
}
