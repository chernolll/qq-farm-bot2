<script setup lang="ts">
import type { CaptureConfig } from '@/composables/useAdminSystemConfig'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'

defineProps<{
  captureConfigSaving: boolean
  captureConfigTesting: boolean
}>()

defineEmits<{
  testCapture: []
  saveCapture: []
}>()

const localCaptureConfig = defineModel<CaptureConfig>('localCaptureConfig', { required: true })
</script>

<template>
  <div class="border border-gray-200 rounded-lg bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
    <h4 class="mb-3 flex items-center gap-2 text-base text-gray-900 font-bold dark:text-gray-100">
      <div class="i-carbon-data-connected" />
      Code/GID 抓取服务
    </h4>

    <div class="grid mb-3 gap-3 md:grid-cols-3">
      <div class="rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-700 dark:bg-gray-900/40 dark:text-gray-200">
        <div class="text-xs text-gray-500 dark:text-gray-400">
          添加账号入口
        </div>
        <div class="mt-1 font-semibold">
          {{ localCaptureConfig.enabled && localCaptureConfig.running !== false ? '已开放' : '已关闭' }}
        </div>
      </div>
      <div class="rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-700 dark:bg-gray-900/40 dark:text-gray-200">
        <div class="text-xs text-gray-500 dark:text-gray-400">
          API Token
        </div>
        <div class="mt-1 font-semibold">
          {{ localCaptureConfig.embedded ? '嵌入模式' : (localCaptureConfig.apiToken || localCaptureConfig.tokenConfigured ? '已配置' : '未配置') }}
        </div>
      </div>
      <div class="rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-700 dark:bg-gray-900/40 dark:text-gray-200">
        <div class="text-xs text-gray-500 dark:text-gray-400">
          QQ 好友 GID
        </div>
        <div class="mt-1 font-semibold">
          {{ localCaptureConfig.autoImportQqGids ? '自动导入' : '不导入' }}
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 text-sm">
      <div class="col-span-2">
        <BaseSwitch
          v-model="localCaptureConfig.enabled"
          label="允许使用抓包登录添加账号"
        />
        <div v-if="localCaptureConfig.embedded" class="mt-1 text-xs opacity-70" style="color: var(--theme-text);">
          默认开启并随应用启动嵌入服务；关闭后停止服务，手机 Wi-Fi 代理端口固定为 18000
        </div>
      </div>
      <template v-if="!localCaptureConfig.embedded">
        <BaseInput
          v-model="localCaptureConfig.apiBase"
          label="抓包服务地址"
          type="text"
          placeholder="http://127.0.0.1:8450"
          class="col-span-2"
        />
        <BaseInput
          v-model="localCaptureConfig.apiToken"
          label="API Token"
          type="password"
          :placeholder="localCaptureConfig.tokenConfigured ? '已配置，留空保持不变' : '请输入抓包服务 API Token'"
          class="col-span-2"
        />
      </template>
      <div class="col-span-2">
        <BaseSwitch
          v-model="localCaptureConfig.autoImportQqGids"
          label="QQ 抓取完成后自动导入好友 GID"
        />
      </div>
    </div>

    <div class="mt-3 flex flex-wrap justify-end gap-2">
      <BaseButton
        variant="secondary"
        size="sm"
        :loading="captureConfigTesting"
        :disabled="localCaptureConfig.embedded && localCaptureConfig.running === false"
        @click="$emit('testCapture')"
      >
        <span class="i-carbon-connection-signal" />
        测试连接
      </BaseButton>
      <BaseButton
        variant="primary"
        size="sm"
        :loading="captureConfigSaving"
        @click="$emit('saveCapture')"
      >
        保存抓包配置
      </BaseButton>
    </div>

    <div class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 leading-5 dark:bg-amber-900/20 dark:text-amber-200">
      抓包服务会在本机监听代理端口（默认 18000），并签发根 CA 证书。仅在自己的设备和可信网络中使用。
    </div>
  </div>
</template>
