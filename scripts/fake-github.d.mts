type Body = Record<string, unknown>
interface Answer { status: number; body?: Body & { tree?: { path: string }[] }; raw?: Uint8Array }
export interface FakeGithub {
  state: { repo: string; token: string; private: boolean; push: boolean; empty: boolean; down: boolean; refs: Record<string, string>; asked: { method: string; url: string; body?: Body }[] }
  handle(method: string, url: string, authorization?: string, body?: Body): Answer
  files(branch?: string): { path: string; sha: string; size: number }[]
  read(path: string): Uint8Array | undefined
  seed(branch: string, entries: { path: string; text: string }[]): void
}
export function fakeGithub(options?: { repo?: string; token?: string }): FakeGithub
