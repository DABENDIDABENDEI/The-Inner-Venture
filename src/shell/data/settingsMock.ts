import type { SettingsRepo } from './settingsRepo'

const repo: SettingsRepo = {
  async listApiProfiles() {
    return [
      { id: 'main', name: '主线聊天', baseUrl: 'https://api.example.com/v1', model: 'model-large', slots: ['chat', 'sms'] },
      { id: 'cheap', name: '便宜的总结', baseUrl: 'https://api.example.com/v1', model: 'model-small', slots: ['diary', 'summary'] },
    ]
  },
}

export default repo
