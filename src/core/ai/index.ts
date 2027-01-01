// AI 服務：API 配置、提供者資訊、拉模型和測試連線。
export * from './types'
export { PROVIDERS, providerInfo, endpointHost, maskKey, parseEndpointAndKey, type ProviderInfo } from './providers'
export { profiles, activeId, activeProfile, aiReady, isReady, backupId, backupProfile, backupReady, profileFor, getProfile, setActiveProfile, createProfile, duplicateProfile, removeProfile, setModel, setModels } from './profiles'
export { fetchModelIds, testConnection, parseModelList, geminiModelsUrl, replyText, isNetworkError } from './client'
export { chat, type ChatOptions } from './chat'
export { aiLog, failureLine, freshFailures, hideKey, type AiFailure, type AiLog } from './log'
export { requestBody, claudeMessages, readChunk } from './request'
export { cleanText, looseJson, looseRows, type LooseRow } from './json'
