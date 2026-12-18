/**
 * Spanish poetry tools: syllable counting, rhyme detection, rhyme scheme.
 */

// ---------- Syllable counting ----------

const VOWELS = 'aeiouáéíóúü'
const STRONG_VOWELS = 'aeoáéó'      // vocales fuertes (abren sílaba)
const WEAK_VOWELS = 'iuüíú'         // vocales débiles (cierran sílaba)
const ACCENTED_VOWELS = 'áéíóú'

function isVowel(ch) {
  return VOWELS.includes(ch.toLowerCase())
}

function isStrong(ch) {
  return STRONG_VOWELS.includes(ch.toLowerCase())
}

function isWeak(ch) {
  return WEAK_VOWELS.includes(ch.toLowerCase())
}

function isAccented(ch) {
  return ACCENTED_VOWELS.includes(ch.toLowerCase())
}

/**
 * Count syllables in a single Spanish word (grammatical syllables).
 * Handles diphthongs (weak+strong, strong+weak, weak+weak), triphthongs,
 * and hiatus (accented weak vowel breaks the diphthong).
 */
export function countWordSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, '')
  if (!w) return 0

  let count = 0
  let i = 0
  while (i < w.length) {
    if (!isVowel(w[i])) {
      i++
      continue
    }

    // Start of a vowel cluster.
    let cluster = ''
    let j = i
    while (j < w.length && isVowel(w[j])) {
      cluster += w[j]
      j++
    }

    count += countVowelCluster(cluster)
    i = j
  }

  return count
}

function countVowelCluster(cluster) {
  const n = cluster.length
  if (n <= 1) return 1

  // Hiatus: any accented weak vowel in the middle of a cluster breaks it.
  // Exception: if the accented vowel is at the start/end and is the only
  // accented one, it can still form a diphthong with a strong vowel.
  // Simplified rule: an accented weak vowel (í, ú) always creates a hiatus.
  for (let k = 0; k < n; k++) {
    const ch = cluster[k]
    if ((ch === 'í' || ch === 'ú') && k > 0 && k < n - 1) {
      // Accented weak vowel in the middle: break into syllables.
      // Split the cluster at that point and count each part.
      const left = cluster.slice(0, k + 1)
      const right = cluster.slice(k + 1)
      return countVowelCluster(left) + countVowelCluster(right)
    }
  }

  // If there's an accented weak vowel (í/ú) that is the only accent and forms
  // a hiatus (e.g. "país"), split.
  // Rules:
  //  - Two strong vowels (a, e, o) → hiatus (2 syllables). "leer" = le-er.
  //  - One strong + one weak (unaccented) → diphthong (1). "aire" = ai-re.
  //  - Two weak vowels → diphthong (1). "ciudad" = ciu-dad.
  //  - Any accented weak vowel (í/ú) adjacent to a strong → hiatus (2).
  //    "país" = pa-ís, "frío" = frí-o.
  let syllables = 0
  let k = 0
  while (k < n) {
    const ch = cluster[k]
    if (k + 1 < n) {
      const next = cluster[k + 1]
      // Hiatus: two strong, or an accented weak next to strong.
      if (isStrong(ch) && isStrong(next)) {
        syllables += 1
        k += 1
        continue
      }
      if ((ch === 'í' || ch === 'ú') && isStrong(next)) {
        syllables += 1
        k += 1
        continue
      }
      if (isStrong(ch) && (next === 'í' || next === 'ú')) {
        syllables += 1
        k += 1
        continue
      }
      // Otherwise diphthong: consume both.
      syllables += 1
      k += 2
    } else {
      syllables += 1
      k += 1
    }
  }
  return syllables
}

/**
 * Count syllables in a line of verse.
 * Applies sinalefa (vowel at end of word + vowel at start of next = 1 syllable).
 * Returns { syllables, appliedSinalefas }.
 */
export function countLineSyllables(line) {
  const words = line.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return { syllables: 0, appliedSinalefas: 0 }

  let total = 0
  for (const w of words) total += countWordSyllables(w)

  // Sinalefa: between the last vowel of a word and the first vowel of the next,
  // if they are adjacent (no consonants between), they merge into one syllable.
  let sinalefas = 0
  for (let i = 0; i < words.length - 1; i++) {
    const last = words[i].slice(-1)
    const first = words[i + 1].charAt(0)
    if (isVowel(last) && isVowel(first)) {
      total -= 1
      sinalefas += 1
    }
  }

  return { syllables: total, appliedSinalefas: sinalefas }
}

/**
 * Classify a verse by its metric length:
 * - arte menor: <= 8 syllables
 * - arte mayor: >= 9 syllables
 */
export function classifyVerse(syllables) {
  if (syllables <= 8) return 'arte menor'
  return 'arte mayor'
}

// ---------- Rhyme detection ----------

/**
 * Get the last N syllables of a word (approximate, by letters).
 * For consonante rhyme, compare from the last stressed vowel to the end.
 * For asonante rhyme, compare only the vowels from the last stressed vowel.
 */
function stressedVowelIndex(word) {
  const w = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, '')
  if (!w) return -1
  for (let i = 0; i < w.length; i++) {
    if (isAccented(w[i])) return i
  }
  const lastChar = w[w.length - 1]
  const isLlana = VOWELS.includes(lastChar) || lastChar === 'n' || lastChar === 's'
  const vowelPositions = []
  let i = 0
  while (i < w.length) {
    if (isVowel(w[i])) {
      const start = i
      while (i < w.length && isVowel(w[i])) i++
      let nucleusIdx = start
      for (let k = start; k < i; k++) {
        if (isStrong(w[k])) nucleusIdx = k
      }
      vowelPositions.push(nucleusIdx)
    } else {
      i++
    }
  }
  if (vowelPositions.length === 0) return -1
  if (isLlana) {
    return vowelPositions.length >= 2 ? vowelPositions[vowelPositions.length - 2] : vowelPositions[0]
  }
  return vowelPositions[vowelPositions.length - 1]
}

export function consonanteEnding(word) {
  const w = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, '')
  const idx = stressedVowelIndex(w)
  if (idx < 0) return w
  return w.slice(idx)
}

export function asonanteEnding(word) {
  const w = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, '')
  const idx = stressedVowelIndex(w)
  if (idx < 0) return ''
  const tail = w.slice(idx)
  // Remove consonants, keep only vowels.
  return tail.split('').filter(isVowel).join('')
}

/**
 * Check if two words rhyme consonantly.
 */
export function rhymesConsonant(a, b) {
  const ea = consonanteEnding(a)
  const eb = consonanteEnding(b)
  // Consonant rhyme: the ending from the stressed vowel must match exactly,
  // and must have at least 2 characters (vowel + something).
  return ea.length >= 2 && ea === eb
}

/**
 * Check if two words rhyme assonantly.
 */
export function rhymesAssonant(a, b) {
  const ea = asonanteEnding(a)
  const eb = asonanteEnding(b)
  return ea.length > 0 && ea === eb
}

// ---------- Rhyme scheme ----------

/**
 * Given an array of verse lines, compute a rhyme scheme (A, B, C...).
 * Two verses get the same letter if they rhyme (consonant by default).
 * Returns an array of letters.
 */
export function computeRhymeScheme(lines, { mode = 'consonant' } = {}) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const groups = [] // each group is an array of line indices
  const scheme = []

  for (let i = 0; i < lines.length; i++) {
    const lastWord = lastWordOf(lines[i])
    let assigned = null
    for (let g = 0; g < groups.length; g++) {
      const refWord = lastWordOf(lines[groups[g][0]])
      const matches =
        mode === 'consonant'
          ? rhymesConsonant(refWord, lastWord)
          : rhymesAssonant(refWord, lastWord)
      if (matches) {
        groups[g].push(i)
        assigned = letters[g]
        break
      }
    }
    if (!assigned) {
      groups.push([i])
      assigned = letters[groups.length - 1]
    }
    scheme.push(assigned)
  }

  return scheme
}

function lastWordOf(line) {
  const words = line.trim().split(/\s+/).filter(Boolean)
  return words.length ? words[words.length - 1].replace(/[.,;:!?¡¿"']/g, '') : ''
}

// ---------- Rhyme finder (uses dictionary) ----------

/**
 * Find words in the dictionary that rhyme with the given word.
 */
export function findRhymes(word, dict, { mode = 'consonant', limit = 20 } = {}) {
  const target = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, '')
  if (!target) return []
  const groups = mode === 'consonant' ? dict.consonant : dict.assonant
  if (!groups) return []
  const ending = mode === 'consonant' ? consonanteEnding(target) : asonanteEnding(target)
  if (!ending) return []
  const words = groups[ending] || []
  return words.filter((w) => w !== target).slice(0, limit)
}