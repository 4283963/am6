<script setup lang="ts">
import type { SerialStatus } from '../types'
import { Circle, Activity, AlertTriangle, Usb } from 'lucide-vue-next'

defineProps<{
  status: SerialStatus
  errorMessage: string | null
}>()
</script>

<template>
  <div class="bg-bg-secondary border-t border-border-color px-4 py-2 flex items-center justify-between text-sm">
    <div class="flex items-center gap-6">
      <div class="flex items-center gap-2">
        <Circle
          :class="[
            'w-3 h-3 fill-current',
            status.isConnected ? 'text-accent-green animate-pulse-slow' : 'text-text-muted',
          ]"
        />
        <span :class="status.isConnected ? 'text-accent-green' : 'text-text-muted'">
          {{ status.isConnected ? '已连接' : '未连接' }}
        </span>
        <span v-if="status.config" class="text-text-secondary">
          <Usb class="w-4 h-4 inline mr-1" />
          {{ status.config.path }}
        </span>
        <span v-if="status.config" class="text-text-muted">
          {{ status.config.baudRate }} {{ status.config.dataBits }}{{ status.config.parity.charAt(0).toUpperCase() }}{{ status.config.stopBits }}
        </span>
      </div>

      <div class="flex items-center gap-2 text-text-secondary">
        <Activity class="w-4 h-4" />
        <span>报文: <span class="text-text-primary font-medium">{{ status.packetCount }}</span></span>
      </div>

      <div class="flex items-center gap-2 text-text-secondary">
        <AlertTriangle
          :class="status.errorCount > 0 ? 'text-accent-orange' : 'text-text-muted'"
          class="w-4 h-4"
        />
        <span>
          CRC错误:
          <span
            :class="status.errorCount > 0 ? 'text-accent-orange font-medium' : 'text-text-primary'"
          >
            {{ status.errorCount }}
          </span>
        </span>
      </div>
    </div>

    <div class="flex items-center gap-4">
      <div v-if="errorMessage" class="text-accent-red flex items-center gap-2">
        <AlertTriangle class="w-4 h-4" />
        {{ errorMessage }}
      </div>
      <div class="text-text-muted">
        Modbus-RTU 串口调试工具 v1.0
      </div>
    </div>
  </div>
</template>
