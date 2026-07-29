import type { PromptExport, PromptProfiles } from '@/types/prompts'
export function parsePromptImport(text: string, filename: string): PromptExport {
  if (filename.toLowerCase().endsWith('.txt')) {
    const name = filename.replace(/\.txt$/i, '').trim()
    if (!name) throw new Error('Invalid prompt filename.')
    return { format_version: 1, active: name, profiles: [{ id: name, name, content: text }] }
  }
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('Invalid prompt JSON.')
  }
  if (typeof value !== 'object' || !value) throw new Error('Invalid prompt JSON.')
  const raw = value as Record<string, unknown>
  if (raw.format_version !== 1 || !Array.isArray(raw.profiles))
    throw new Error('Unsupported prompt export format.')
  const profiles = raw.profiles.map((item) => {
    if (typeof item !== 'object' || !item) throw new Error('Invalid prompt profile entry.')
    const profile = item as Record<string, unknown>
    if (
      typeof profile.id !== 'string' ||
      typeof profile.name !== 'string' ||
      typeof profile.content !== 'string' ||
      profile.id !== profile.name ||
      !profile.name.trim()
    )
      throw new Error('Invalid prompt profile entry.')
    return { id: profile.id, name: profile.name, content: profile.content }
  })
  if (!profiles.length) throw new Error('Prompt import is empty.')
  const active = raw.active === null || typeof raw.active === 'string' ? raw.active : null
  if (active && !profiles.some((profile) => profile.name === active))
    throw new Error('Active prompt is missing from import.')
  return { format_version: 1, active, profiles }
}
export function buildPromptExport(value: PromptProfiles): PromptExport {
  return {
    format_version: 1,
    active: value.active,
    profiles: value.names.map((name) => ({ id: name, name, content: value.profiles[name] ?? '' })),
  }
}
export function downloadPromptExport(value: PromptProfiles) {
  const blob = new Blob([JSON.stringify(buildPromptExport(value), null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = globalThis.URL.createObjectURL(blob)
  try {
    const link = globalThis.document.createElement('a')
    link.href = url
    link.download = 'llm-relay-desk-prompts.json'
    link.click()
  } finally {
    globalThis.URL.revokeObjectURL(url)
  }
}
