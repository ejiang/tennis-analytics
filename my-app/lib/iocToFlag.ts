import { convertIocCode } from 'convert-country-codes'

export function iocToFlag(ioc: string): string {
  const result = convertIocCode(ioc)
  if (!result?.iso2) return ''
  return String.fromCodePoint(...[...result.iso2.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65))
}
