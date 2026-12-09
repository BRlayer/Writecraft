/**
 * Pure text analysis functions. No dependencies, no DOM, no async.
 * All functions take a string and return plain objects.
 */

const STOPWORDS_ES = new Set([
  'de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'del', 'se', 'las', 'por',
  'un', 'para', 'con', 'no', 'una', 'su', 'al', 'lo', 'como', 'más', 'pero',
  'sus', 'le', 'ya', 'o', 'este', 'sí', 'porque', 'esta', 'entre', 'cuando',
  'muy', 'sin', 'sobre', 'también', 'me', 'hasta', 'hay', 'donde', 'quien',
  'desde', 'todo', 'nos', 'durante', 'todos', 'uno', 'les', 'ni', 'contra',
  'otros', 'ese', 'eso', 'ante', 'ellos', 'e', 'esto', 'mí', 'antes', 'algunos',
  'qué', 'unos', 'yo', 'otro', 'otras', 'otra', 'él', 'tanto', 'esa', 'estos',
  'mucho', 'quienes', 'nada', 'muchos', 'cual', 'poco', 'ella', 'estar', 'estas',
  'algunas', 'algo', 'nosotros', 'mi', 'mis', 'tú', 'te', 'ti', 'tu', 'tus',
  'ellas', 'nosotras', 'vosotros', 'vosotras', 'os', 'mío', 'mía', 'míos',
  'mías', 'tuyo', 'tuya', 'tuyos', 'tuyas', 'suyo', 'suya', 'suyos', 'suyas',
  'nuestro', 'nuestra', 'nuestros', 'nuestras', 'vuestro', 'vuestra',
  'vuestros', 'vuestras', 'esos', 'esas', 'estoy', 'estás', 'está', 'estamos',
  'estáis', 'están', 'ser', 'soy', 'eres', 'es', 'somos', 'sois', 'son',
  'fue', 'fueron', 'era', 'eran', 'he', 'has', 'ha', 'hemos', 'habéis', 'han',
])

/**
 * Split text into sentences. Simple heuristic: split on . ! ? followed by
 * whitespace or end-of-string.
 */
export function splitSentences(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/**
 * Split text into words. Strips punctuation. Lowercases for analysis.
 */
export function splitWords(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0)
}

/**
 * Count occurrences of each word (excluding stopwords and short words).
 * Returns array of { word, count } sorted by count descending.
 */
export function findRepetitions(text, { minCount = 4, minLength = 4, useStopwords = true } = {}) {
  const words = splitWords(text)
  const counts = new Map()
  for (const w of words) {
    if (w.length < minLength) continue
    if (useStopwords && STOPWORDS_ES.has(w)) continue
    counts.set(w, (counts.get(w) || 0) + 1)
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= minCount)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
}

/**
 * Find adverbs ending in "-mente" (Spanish).
 */
export function findAdverbs(text) {
  const words = splitWords(text)
  const counts = new Map()
  for (const w of words) {
    if (!w.endsWith('mente') || w.length < 8) continue
    counts.set(w, (counts.get(w) || 0) + 1)
  }
  return [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
}

/**
 * Lexical diversity: unique words / total words.
 */
export function lexicalDiversity(text) {
  const words = splitWords(text)
  if (words.length === 0) return { unique: 0, total: 0, ratio: 0 }
  const unique = new Set(words).size
  return {
    unique,
    total: words.length,
    ratio: unique / words.length,
  }
}

/**
 * Average sentence length (in words).
 */
export function averageSentenceLength(text) {
  const sentences = splitSentences(text)
  if (sentences.length === 0) return 0
  const totalWords = sentences.reduce((sum, s) => sum + splitWords(s).length, 0)
  return totalWords / sentences.length
}

/**
 * Longest sentences (top N), with word count.
 */
export function longestSentences(text, topN = 5) {
  const sentences = splitSentences(text)
  return sentences
    .map((s) => ({ text: s, words: splitWords(s).length }))
    .sort((a, b) => b.words - a.words)
    .slice(0, topN)
}

/**
 * Full analysis report.
 */
export function analyze(text, options = {}) {
  return {
    repetitions: findRepetitions(text, options.repetitions || {}),
    adverbs: findAdverbs(text),
    diversity: lexicalDiversity(text),
    avgSentenceLength: averageSentenceLength(text),
    longestSentences: longestSentences(text, options.topLongest || 5),
  }
}