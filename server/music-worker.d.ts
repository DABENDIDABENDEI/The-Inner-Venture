export function md5(bytes: Uint8Array): Uint8Array
export function aesEcb(bytes: Uint8Array, key: Uint8Array): Uint8Array
export function seal(path: string, data: object): string
export function sealWeb(data: object, secret?: string): Promise<{ params: string; encSecKey: string }>
declare const worker: { fetch(request: Request): Promise<Response> }
export default worker
