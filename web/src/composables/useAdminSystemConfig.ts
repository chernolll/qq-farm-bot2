import { ref } from 'vue'
import api from '@/api'

export interface SystemConfig {
  serverUrl: string
  clientVersion: string
  platform: string
  os: string
}

export interface CaptureConfig {
  enabled: boolean
  embedded: boolean
  running: boolean
  apiBase: string
  apiToken: string
  tokenConfigured: boolean
  autoImportQqGids: boolean
}

interface UseAdminSystemConfigOptions {
  showAlert: (message: string, type?: 'primary' | 'danger') => void
}

const defaultSystemConfigValues: SystemConfig = {
  serverUrl: 'wss://gate-obt.nqf.qq.com/prod/ws',
  clientVersion: '1.13.0.5_20260723',
  platform: 'qq',
  os: 'iOS',
}

const defaultCaptureConfig: CaptureConfig = {
  enabled: true,
  embedded: true,
  running: false,
  apiBase: 'http://127.0.0.1:8450',
  apiToken: '',
  tokenConfigured: false,
  autoImportQqGids: true,
}

export function useAdminSystemConfig(options: UseAdminSystemConfigOptions) {
  const systemConfigSaving = ref(false)
  const systemConfigLoading = ref(false)
  const captureConfigSaving = ref(false)
  const captureConfigTesting = ref(false)

  const localSystemConfig = ref<SystemConfig>({ ...defaultSystemConfigValues })
  const defaultSystemConfig = ref<SystemConfig>({ ...defaultSystemConfigValues })
  const localCaptureConfig = ref<CaptureConfig>({ ...defaultCaptureConfig })

  const platformOptions = [
    { label: 'QQ', value: 'qq' },
    { label: '微信', value: 'wx' },
  ]

  const osOptions = [
    { label: 'iOS', value: 'iOS' },
    { label: 'Android', value: 'Android' },
  ]

  async function loadCaptureConfig() {
    try {
      const { data } = await api.get('/api/admin/capture-config')
      if (data?.ok && data.data)
        localCaptureConfig.value = { ...defaultCaptureConfig, ...data.data, apiToken: '' }
    }
    catch (e: any) {
      console.error('加载抓包服务配置失败:', e)
    }
  }

  async function handleTestCaptureConfig() {
    captureConfigTesting.value = true
    try {
      const { data } = await api.post('/api/admin/capture-config/test', localCaptureConfig.value, { timeout: 20000 })
      if (data?.ok) {
        const proxyPort = Number(data.data?.proxyPort) || 18000
        options.showAlert(`连接成功，代理端口 ${proxyPort} 可用`, 'primary')
      }
      else {
        options.showAlert(data?.error || '连接失败', 'danger')
      }
    }
    catch (e: any) {
      options.showAlert(e?.response?.data?.error || `连接失败: ${e.message || '未知错误'}`, 'danger')
    }
    finally {
      captureConfigTesting.value = false
    }
  }

  async function handleSaveCaptureConfig() {
    captureConfigSaving.value = true
    try {
      const { data } = await api.post('/api/admin/capture-config', {
        ...localCaptureConfig.value,
        confirmed: true,
      })
      if (data?.ok && data.data) {
        localCaptureConfig.value = { ...defaultCaptureConfig, ...data.data, apiToken: '' }
        options.showAlert('Code/GID 抓取服务配置已保存', 'primary')
      }
      else {
        options.showAlert(data?.error || '保存失败', 'danger')
      }
    }
    catch (e: any) {
      options.showAlert(e?.response?.data?.error || `保存失败: ${e.message || '未知错误'}`, 'danger')
    }
    finally {
      captureConfigSaving.value = false
    }
  }

  async function loadSystemConfig() {
    systemConfigLoading.value = true
    try {
      const { data } = await api.get('/api/settings/system-config')
      if (data?.ok) {
        if (data.data.saved)
          localSystemConfig.value = { ...data.data.saved }
        if (data.data.default)
          defaultSystemConfig.value = { ...data.data.default }
      }
    }
    catch (e: any) {
      console.error('加载系统配置失败:', e)
    }
    finally {
      systemConfigLoading.value = false
    }
  }

  async function handleResetSystemConfig() {
    systemConfigSaving.value = true
    try {
      const { data } = await api.post('/api/settings/system-config/reset', {
        confirmed: true,
      })
      if (data?.ok) {
        localSystemConfig.value = { ...data.data.saved }
        options.showAlert('系统配置已重置为默认值', 'primary')
      }
      else {
        options.showAlert(data?.error || '重置失败', 'danger')
      }
    }
    catch (e: any) {
      options.showAlert(`重置失败: ${e.message || '未知错误'}`, 'danger')
    }
    finally {
      systemConfigSaving.value = false
    }
  }

  return {
    systemConfigSaving,
    localSystemConfig,
    defaultSystemConfig,
    platformOptions,
    osOptions,
    loadSystemConfig,
    handleResetSystemConfig,
    captureConfigSaving,
    captureConfigTesting,
    localCaptureConfig,
    loadCaptureConfig,
    handleTestCaptureConfig,
    handleSaveCaptureConfig,
  }
}
