// 現在執行的版本，和網站上是不是已經有新的。版本用打包後的檔名認，每次改版都不一樣。
const nameOf = (doc: Document): string => doc.querySelector('script[type=module][src]')?.getAttribute('src')?.split('/').pop()?.split('?')[0] ?? ''

export const currentVersion = (): string => nameOf(document).replace(/^index-|\.\w+$/g, '')

/** 連不上時不知道，回 undefined。 */
export async function hasUpdate(): Promise<boolean | undefined> {
  try {
    const res = await fetch(location.pathname, { cache: 'no-store' })
    if (!res.ok) return undefined
    const latest = nameOf(new DOMParser().parseFromString(await res.text(), 'text/html'))
    return latest ? latest !== nameOf(document) : undefined
  } catch {
    return undefined
  }
}
