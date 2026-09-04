import net from 'node:net'

export function validateTarget(input: string) {
  const value = input.trim()
  if (!value || value.length > 253) throw new Error('Invalid target')
  const hostname = value.replace(/^https?:\/\//, '').split('/')[0].split(':')[0].toLowerCase()
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.local') || net.isIP(hostname)) {
    if (net.isIP(hostname)) {
      const parts = hostname.split('.').map(Number)
      if (parts[0] === 10 || parts[0] === 127 || (parts[0] === 192 && parts[1] === 168) || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)) throw new Error('Private targets are not allowed')
    } else throw new Error('Local targets are not allowed')
  }
  if (!/^[a-z0-9.-]+$/.test(hostname) || hostname.startsWith('.') || hostname.endsWith('.')) throw new Error('Invalid hostname')
  return hostname
}
