// 已經載好的畫面。載好的可以馬上畫，不用先放一格空的等它，換畫面時才不會閃一下空桌布。
import type { Component } from 'vue'
import type { LazyComponent } from '@/core/feature'
import { persist } from './recover'

const loaded = new Map<LazyComponent, Component>()

export async function loadScreen(load: LazyComponent): Promise<void> {
  if (!loaded.has(load)) loaded.set(load, (await load()).default as Component)
}

/** 點開時用的：載不到會自己再試幾次。 */
export const openScreen = async (load: LazyComponent): Promise<Component> => {
  await persist(() => loadScreen(load))
  return loaded.get(load)!
}

export const loadedScreen = (load: LazyComponent): Component | undefined => loaded.get(load)
