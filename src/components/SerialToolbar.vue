<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { RefreshCw, Plug, Unplug, Trash2, Send } from 'lucide-vue-next'
import type { SerialConfig, PortInfo } from '../types'
import { parseHexString, calculateCRC16 } from '../utils/modbus'

const props = defineProps<{
  ports: PortInfo[]
  isConnected: boolean
  currentConfig: SerialConfig | null
}>()

const emit = defineEmits<{
  (e: 'refresh'): void
  (e: 'connect', config: SerialConfig): void
  (e: 'disconnect'): void
  (e: 'clear'): void
  (e: 'sendData', data: number[]): void
}>()

const selectedPort = ref('')
const baudRate = ref(9600)
const dataBits = ref<5 | 6 | 7 | 8>(8)
const stopBits = ref<1 | 2>(1)
const parity = ref<'none' | 'even' | 'odd'>('none')
const sendHexInput = ref('01 03 00 00 00 0A')
const appendCRC = ref(true)

const baudRateOptions = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600]

const canConnect = computed(() => selectedPort.value && !props.isConnected)
const portLabel = computed(() => {
  const port = props.ports.find((p) => p.path === selectedPort.value)
  if (!port) return selectedPort.value
  const desc = [port.manufacturer, port.serialNumber].filter(Boolean).join(' - ')
  return desc ? `${port.path} (${desc})` : port.path
})

watch(
  () => props.ports,
  (newPorts) => {
    if (newPorts.length > 0 && !selectedPort.value) {
      selectedPort.value = newPorts[0].path
    }
  },
  { immediate: true }
)

function handleConnect() {
  if (!selectedPort.value) return
  emit('connect', {
    path: selectedPort.value,
    baudRate: baudRate.value,
    dataBits: dataBits.value,
    stopBits: stopBits.value,
    parity: parity.value,
  })
}

function handleDisconnect() {
  emit('disconnect')
}

function handleSend() {
  try {
    let data = parseHexString(sendHexInput.value)
    if (appendCRC.value && data.length >= 1) {
      const crc = calculateCRC16(data)
      data = [...data, crc & 0xff, (crc >> 8) & 0xff]
    }
    emit('sendData', data)
  } catch (error) {
    console.error('Invalid hex input:', error)
  }
}
</script>

<template>
  <div class="bg-bg-secondary border-b border-border-color p-4">
    <div class="flex flex-wrap gap-4 items-start">
      <div class="flex-1 min-w-[200px]">
        <label class="block text-sm text-text-secondary mb-1.5">串口</label>
        <div class="flex gap-2">
          <select v-model="selectedPort" class="select-field flex-1" :disabled="isConnected">
            <option v-for="port in ports" :key="port.path" :value="port.path">
              {{ port.path }}
              <template v-if="port.manufacturer || port.serialNumber">
                ({{ [port.manufacturer, port.serialNumber].filter(Boolean).join(' - ') }})
              </template>
            </option>
            <option v-if="ports.length === 0" value="">
              未检测到串口
            </option>
          </select>
          <button class="btn btn-secondary" @click="$emit('refresh')" :disabled="isConnected">
            <RefreshCw class="w-4 h-4" />
          </button>
        </div>
      </div>

      <div class="w-[120px]">
        <label class="block text-sm text-text-secondary mb-1.5">波特率</label>
        <select v-model.number="baudRate" class="select-field w-full" :disabled="isConnected">
          <option v-for="rate in baudRateOptions" :key="rate" :value="rate">{{ rate }}</option>
        </select>
      </div>

      <div class="w-[80px]">
        <label class="block text-sm text-text-secondary mb-1.5">数据位</label>
        <select v-model.number="dataBits" class="select-field w-full" :disabled="isConnected">
          <option :value="5">5</option>
          <option :value="6">6</option>
          <option :value="7">7</option>
          <option :value="8">8</option>
        </select>
      </div>

      <div class="w-[80px]">
        <label class="block text-sm text-text-secondary mb-1.5">停止位</label>
        <select v-model.number="stopBits" class="select-field w-full" :disabled="isConnected">
          <option :value="1">1</option>
          <option :value="2">2</option>
        </select>
      </div>

      <div class="w-[100px]">
        <label class="block text-sm text-text-secondary mb-1.5">校验位</label>
        <select v-model="parity" class="select-field w-full" :disabled="isConnected">
          <option value="none">无</option>
          <option value="even">偶校验</option>
          <option value="odd">奇校验</option>
        </select>
      </div>

      <div class="flex gap-2 items-end">
        <button
          v-if="!isConnected"
          class="btn btn-primary"
          :disabled="!canConnect"
          @click="handleConnect"
        >
          <Plug class="w-4 h-4" />
          连接
        </button>
        <button v-else class="btn btn-danger" @click="handleDisconnect">
          <Unplug class="w-4 h-4" />
          断开
        </button>
        <button class="btn btn-secondary" @click="$emit('clear')">
          <Trash2 class="w-4 h-4" />
          清空
        </button>
      </div>
    </div>

    <div class="flex gap-3 items-center mt-4">
      <div class="flex-1">
        <label class="block text-sm text-text-secondary mb-1.5">发送数据 (HEX)</label>
        <div class="flex gap-2">
          <input
            v-model="sendHexInput"
            type="text"
            class="input-field flex-1 font-mono text-sm"
            placeholder="输入十六进制数据，如: 01 03 00 00 00 0A"
          />
          <label class="flex items-center gap-2 text-sm text-text-secondary">
            <input type="checkbox" v-model="appendCRC" class="rounded bg-bg-tertiary border-border-color" />
            自动CRC
          </label>
          <button
            class="btn btn-primary"
            :disabled="!isConnected || !sendHexInput.trim()"
            @click="handleSend"
          >
            <Send class="w-4 h-4" />
            发送
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
