# Group strings that are anagrams of each other, LeetCode 49. Two tags are
# anagrams exactly when they have the same letter counts, so a tuple of 26
# counts is a key every member of a group shares and no outsider does.


class Solution:
    def groupAnagrams(self, tags: List[str]) -> List[List[str]]:
        groups = {}
        base = ord('a')
        for tag in tags:
            counts = [0] * 26
            for ch in tag:
                counts[ord(ch) - base] += 1
            groups.setdefault(tuple(counts), []).append(tag)
        return list(groups.values())
