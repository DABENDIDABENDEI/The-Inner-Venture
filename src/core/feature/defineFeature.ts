import type { FeatureManifest } from './types'

/** 只是幫 manifest 套上型別，方便編輯器提示。 */
export function defineFeature<T extends FeatureManifest>(manifest: T): T {
  return manifest
}
