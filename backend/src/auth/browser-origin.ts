interface BrowserRequest {
  origin?: string
  referer?: string
  fetchSite?: string
  host?: string
  protocol: string
}

function httpOrigin(value?: string): URL | undefined {
  if (!value) return
  try {
    const url = new URL(value)
    if ((url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password)
      return url
  } catch {
    return undefined
  }
}

export function browserOrigin(request: BrowserRequest, allowedOrigin?: string): URL | undefined | false {
  const { origin, referer, fetchSite, host, protocol } = request
  const source = httpOrigin(origin ?? referer)
  if (origin !== undefined && source?.origin !== origin) return false
  if (referer && !source) return false
  if (source && source.origin === allowedOrigin) return source
  if (fetchSite === 'same-origin') return source
  if (fetchSite) return false
  if (!source) return undefined

  const target = httpOrigin(host ? protocol + '://' + host : undefined)
  return source.origin === target?.origin ? source : false
}
