import { describe, expect, it } from 'vitest'
import { de, localeFor, translate } from '@/lib/i18n'
import { es } from '@/lib/i18n-es'

describe('localización', () => {
  it('traduce al español y conserva los parámetros', () => {
    expect(translate('es', 'Language')).toBe('Idioma')
    expect(translate('es', 'Already used by: {action}')).toContain('{action}')
  })

  it('mantiene inglés como respaldo y alemán disponible', () => {
    expect(translate('es', 'Unknown text')).toBe('Unknown text')
    expect(translate('de', 'Language')).toBe('Sprache')
    expect(translate('en', 'Language')).toBe('Language')
  })

  it('incluye los textos del diccionario y usa la región de El Salvador', () => {
    expect(Object.keys(de).filter(key => !es[key])).toEqual([])
    expect(localeFor('es')).toBe('es-SV')
    expect(localeFor('de')).toBe('de-DE')
    expect(localeFor('en')).toBe('en-US')
  })
})
