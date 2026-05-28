export function formatHex(byte: number): string {
  return byte.toString(16).padStart(2, '0').toUpperCase()
}

export function formatHexArray(bytes: number[]): string {
  return bytes.map(formatHex).join(' ')
}

export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  const seconds = date.getSeconds().toString().padStart(2, '0')
  const milliseconds = date.getMilliseconds().toString().padStart(3, '0')
  return `${hours}:${minutes}:${seconds}.${milliseconds}`
}

export function formatDirection(direction: 'rx' | 'tx'): string {
  return direction === 'rx' ? '接收' : '发送'
}

export function formatCrc(crc: number): string {
  return `0x${crc.toString(16).padStart(4, '0').toUpperCase()}`
}

export function parseHexString(input: string): number[] {
  const cleaned = input.replace(/[^0-9A-Fa-f]/g, '')
  const result: number[] = []
  for (let i = 0; i < cleaned.length; i += 2) {
    if (i + 1 < cleaned.length) {
      result.push(parseInt(cleaned.substr(i, 2), 16))
    }
  }
  return result
}
