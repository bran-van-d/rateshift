export type NumberRange = {
  unit: '$' | '%'
  min: number
  max: number
}

export function parseNumber(text: string, { unit, min, max }: NumberRange) {
  const isRate = unit === '%'
  const pattern = isRate ? /^\d+(\.\d{1,2})?$/ : /^(?:\d+|\d{1,3}(?:,\d{3})+)$/
  if (!pattern.test(text)) return null
  const result = isRate ? Math.round(Number(text) * 100) : Number(text.replaceAll(',', ''))
  return result >= min && result <= max ? result : null
}

// The live projection may already reflect a valid prefix of an unfinished entry.
export function finishEdit(original: number, parsed: number | null, cancelled: boolean) {
  return {
    value: cancelled ? original : (parsed ?? original),
    rejected: !cancelled && parsed === null,
  }
}
