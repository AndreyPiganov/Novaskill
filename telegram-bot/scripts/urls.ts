export class InvalidAppUrl extends Error {}

export function deploymentUrls(address: string) {
  const url = URL.parse(address)
  if (
    !url ||
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new InvalidAppUrl('APP_URL должен содержать HTTPS-адрес проекта без дополнительных путей')
  }
  return { report: url.origin, webhook: url.origin + '/api/telegram' }
}
