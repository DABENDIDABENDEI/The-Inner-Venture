// 功能畫面的路由位置。功能之間要跳轉時用這個，不直接 import 對方的畫面。
export function featureRoute(feature: string, screen = 'home', query: Record<string, string> = {}) {
  return { name: 'feature', params: { feature, screen }, query }
}
