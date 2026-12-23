// 已經載好的畫面。載好的可以馬上畫，不用先放一格空的等它，換畫面時才不會閃一下空桌布。
import type { Component } from 'vue'
import type { LazyComponent } from '@/core/feature'

const loaded = new Map<LazyComponent, Component>()

export async function loadScreen(load: LazyComponent): Promise<void> {
  if (!loaded.has(load)) loaded.set(load, (await load()).default as Component)
}

export const loadedScreen = (load: LazyComponent): Component | undefined => loaded.get(load)
