export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

export function parseList(input: string | undefined): string[] {
  if (!input) return []
  return input
    .split(/[,|\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function parseLines(input: string | undefined): string[] {
  if (!input) return []
  return input
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function updateById<T extends { id: string }>(
  items: T[],
  id: string,
  update: (item: T) => T,
): T[] {
  return items.map((item) => (item.id === id ? update(item) : item))
}

export function removeById<T extends { id: string }>(items: T[], id: string): T[] {
  return items.filter((item) => item.id !== id)
}

export function downloadTextFile(
  filename: string,
  content: string,
  type = 'application/json;charset=utf-8',
): void {
  const bridge = (
    window as unknown as {
      AndroidBridge?: { saveFile?: (name: string, data: string, mimeType: string) => boolean }
    }
  ).AndroidBridge
  if (bridge && typeof bridge.saveFile === 'function') {
    const saved = bridge.saveFile(filename, content, type)
    if (saved) return
  }
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}
