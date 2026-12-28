import en from './en.json'
import es from './es.json'

const DICTS = { en, es }
const SUPPORTED = ['en', 'es']
const FALLBACK = 'en'
const STORAGE_KEY = 'writecraft.locale'

let current = FALLBACK

function detectInitial() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && SUPPORTED.includes(stored)) return stored
  } catch {
    // localStorage puede fallar en modo privado estricto; seguimos
  }
  const nav = (navigator.language || FALLBACK).toLowerCase()
  if (nav.startsWith('es')) return 'es'
  return FALLBACK
}

export function initLocale() {
  current = detectInitial()
  document.documentElement.lang = current
  return current
}

export function getLocale() {
  return current
}

export function setLocale(locale) {
  if (!SUPPORTED.includes(locale) || locale === current) return
  current = locale
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // ignorar
  }
  document.documentElement.lang = locale
  window.dispatchEvent(new CustomEvent('writecraft:locale-changed', { detail: { locale } }))
}

export function t(key, params) {
  const dict = DICTS[current] || DICTS[FALLBACK]
  let value = dict[key]
  if (value === undefined) value = DICTS[FALLBACK][key]
  if (value === undefined) {
    if (import.meta.env?.DEV) console.warn(`[i18n] missing key: ${key}`)
    return key
  }
  if (params) {
    value = value.replace(/\{(\w+)\}/g, (_, k) =>
      params[k] !== undefined ? String(params[k]) : `{${k}}`
    )
  }
  return value
}

export const SUPPORTED_LOCALES = SUPPORTED

export function pickLocalized(obj, field) {
  if (!obj) return ''
  const locale = getLocale()
  if (locale !== 'en') {
    const localized = obj[`${field}_${locale}`]
    if (localized) return localized
  }
  return obj[field] ?? ''
}