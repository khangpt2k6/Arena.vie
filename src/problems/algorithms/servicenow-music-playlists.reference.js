// Build the playlist one play at a time and track how many different songs
// it has used so far. Each new play is either a song not heard yet or a song
// heard before. The replay gap in level 2 only shrinks the second choice: the
// last k plays are k different songs, and none of them may play again yet.
//
// A count below MOD times a factor of at most 100 stays under 2^53, so plain
// numbers are exact here and no BigInt is needed.

const MOD = 1e9 + 7

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number} goal
 * @return {number}
 */
var numPlaylists = function(n, goal) {
  // ways[j]: playlists of the length built so far that use exactly j
  // different songs. It starts as the empty playlist.
  let ways = new Array(n + 1).fill(0)
  ways[0] = 1
  for (let play = 0; play < goal; play++) {
    const longer = new Array(n + 1).fill(0)
    for (let j = 1; j <= n; j++) {
      const newSong = ways[j - 1] * (n - j + 1)
      const oldSong = ways[j] * j
      longer[j] = (newSong + oldSong) % MOD
    }
    ways = longer
  }
  return ways[n]
};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number} goal
 * @param {number} k
 * @return {number}
 */
var numMusicPlaylists = function(n, goal, k) {
  // Same table. Of the j songs heard so far, the last k plays block k of
  // them, so only j - k may play again (none while j <= k).
  let ways = new Array(n + 1).fill(0)
  ways[0] = 1
  for (let play = 0; play < goal; play++) {
    const longer = new Array(n + 1).fill(0)
    for (let j = 1; j <= n; j++) {
      const newSong = ways[j - 1] * (n - j + 1)
      const oldSong = ways[j] * Math.max(j - k, 0)
      longer[j] = (newSong + oldSong) % MOD
    }
    ways = longer
  }
  return ways[n]
};
