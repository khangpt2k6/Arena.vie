/**
 * Python scaffolds a room can drop into the shared editor.
 *
 * A blank sheet asks everyone in the room to agree on a shape before anyone
 * writes a line. These are the shapes every interviewer already recognises:
 * a top level function, LeetCode's `class Solution`, a stateful design class,
 * a stdin script, a function with asserts, and a comment outline to think in.
 */

/**
 * The Yjs transaction origin a template load is written with. The proctor
 * reads a big insertion with no typing behind it as injected code, and a
 * scaffold the room itself offered is not that.
 */
export const TEMPLATE_ORIGIN = 'room-template'

export type TemplateId ='outline' | 'function' | 'solution' | 'design' | 'stdin' | 'tests' | 'blank'

export interface CodeTemplate {
  id: TemplateId
  /** What the menu shows. Reads like the first line of the file. */
  label: string
  /** One line on when to reach for it. */
  hint: string
  /** The glyph on the start card, so the shape is recognisable before the label is read. */
  glyph: string
  body: string
}

const OUTLINE = `# Problem:
#   Restate the question in your own words.
#
# Examples:
#   input  ->  output
#
# Approach:
#   1.
#   2.
#   3.
#
# Complexity:
#   Time:  O(?)
#   Space: O(?)
`

const FUNCTION = `def solve(nums: list[int]) -> int:
    """Return the answer for nums."""
    # TODO: implement
    return 0


if __name__ == "__main__":
    print(solve([1, 2, 3]))
`

const SOLUTION = `from typing import List


class Solution:
    def solve(self, nums: List[int]) -> int:
        # TODO: implement
        return 0


if __name__ == "__main__":
    print(Solution().solve([1, 2, 3]))
`

const DESIGN = `class Store:
    """In-memory key-value store. Rename and reshape as needed."""

    def __init__(self) -> None:
        self.data: dict[str, str] = {}

    def set(self, key: str, value: str) -> None:
        self.data[key] = value

    def get(self, key: str) -> str | None:
        return self.data.get(key)

    def delete(self, key: str) -> bool:
        return self.data.pop(key, None) is not None


if __name__ == "__main__":
    store = Store()
    store.set("a", "1")
    print(store.get("a"))
`

const STDIN = `import sys


def main() -> None:
    data = sys.stdin.read().split()
    # TODO: parse data and print the answer
    print(" ".join(data))


if __name__ == "__main__":
    main()
`

const TESTS = `def solve(nums: list[int]) -> int:
    # TODO: implement
    return sum(nums)


def run_tests() -> None:
    assert solve([]) == 0
    assert solve([1, 2, 3]) == 6
    assert solve([-1, 1]) == 0
    print("all tests passed")


if __name__ == "__main__":
    run_tests()
`

export const TEMPLATES: CodeTemplate[] = [
  { id: 'function', label: 'def solve()', hint: 'A plain function with a main guard', glyph: 'def', body: FUNCTION },
  { id: 'solution', label: 'class Solution', hint: 'LeetCode style method on a class', glyph: 'cls', body: SOLUTION },
  { id: 'design', label: 'Design class', hint: 'Stateful object with methods (OOP round)', glyph: '{ }', body: DESIGN },
  { id: 'stdin', label: 'stdin / stdout', hint: 'Read input, print output, like a judge', glyph: '>_', body: STDIN },
  { id: 'tests', label: 'Function + asserts', hint: 'Write tests next to the code', glyph: '✓', body: TESTS },
  { id: 'outline', label: '# Outline', hint: 'Comment skeleton to plan the approach', glyph: '#', body: OUTLINE },
  { id: 'blank', label: 'Empty file', hint: 'Clear the editor', glyph: '∅', body: '' },
]

export function templateById(id: string): CodeTemplate | undefined {
  return TEMPLATES.find((entry) => entry.id === id)
}
