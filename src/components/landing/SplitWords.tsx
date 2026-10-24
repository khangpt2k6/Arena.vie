import { Fragment } from 'react'
import type { CSSProperties } from 'react'

/**
 * A heading's words, each in its own span so they can rise in one after
 * another (landing.css: `.l-word`). The text is still plain words in the
 * heading, so a screen reader and find in page read it as one sentence.
 */
export function SplitWords({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(' ')
  return (
    <>
      {words.map((word, index) => (
        <Fragment key={index}>
          <span className="l-word" style={{ '--w': start + index } as CSSProperties}>
            {word}
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </>
  )
}
