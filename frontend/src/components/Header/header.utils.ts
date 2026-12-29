export function getInitials(name: string | undefined): string {
  if (!name) return 'NN'
  const [first = '', second = ''] = name.trim().split(/\s+/)
  return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase() || 'NN'
}
