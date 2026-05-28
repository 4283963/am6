<script setup lang="ts">
import { ref, watch, nextTick, computed } from 'vue'
import type { ModbusPacket } from '../types'
import {
  formatHexArray,
  formatTimestamp,
  formatDirection,
  formatCrc,
  formatHex,
} from '../utils/format'
import { FUNCTION_CODE_DESCRIPTIONS } from '../types'

const props = defineProps<{
  packets: ModbusPacket[]
  autoScroll: boolean
}>()

const emit = defineEmits<{
  (e: 'update:autoScroll', value: boolean): void
}>()

const tableBodyRef = ref<HTMLDivElement | null>(null)
const hoveredPacket = ref<ModbusPacket | null>(null)

const sortedPackets = computed(() => [...props.packets])

watch(
  () => props.packets.length,
  async () => {
    if (props.autoScroll && tableBodyRef.value) {
      await nextTick()
      tableBodyRef.value.scrollTop = tableBodyRef.value.scrollHeight
    }
  }
)

function handleScroll() {
  if (!tableBodyRef.value) return
  const { scrollTop, scrollHeight, clientHeight } = tableBodyRef.value
  const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
  if (!isAtBottom && props.autoScroll) {
    emit('update:autoScroll', false)
  } else if (isAtBottom && !props.autoScroll) {
    emit('update:autoScroll', true)
  }
}

function getFunctionCodeName(code: number): string {
  const isException = (code & 0x80) !== 0
  if (isException) {
    const baseCode = code & 0x7f
    const baseName = FUNCTION_CODE_DESCRIPTIONS[baseCode] || `0x${baseCode.toString(16).padStart(2, '0')}`
    return `${baseName} (异常)`
  }
  return FUNCTION_CODE_DESCRIPTIONS[code] || `0x${code.toString(16).padStart(2, '0')}`
}

function getRowClass(packet: ModbusPacket, index: number): string {
  const baseClass = index % 2 === 0 ? 'bg-bg-secondary' : 'bg-bg-secondary/50'
  if (!packet.crcValid) {
    return `${baseClass} bg-accent-yellow/20`
  }
  return baseClass
}
</script>

<template>
  <div class="flex-1 flex flex-col overflow-hidden bg-bg-primary">
    <div class="overflow-x-auto border-b border-border-color bg-bg-tertiary">
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-text-secondary">
            <th class="px-3 py-2 font-medium w-[120px]">时间</th>
            <th class="px-3 py-2 font-medium w-[60px]">方向</th>
            <th class="px-3 py-2 font-medium w-[60px]">站号</th>
            <th class="px-3 py-2 font-medium w-[140px]">功能码</th>
            <th class="px-3 py-2 font-medium w-[80px]">数据长度</th>
            <th class="px-3 py-2 font-medium">原始数据 (HEX)</th>
            <th class="px-3 py-2 font-medium">解析结果</th>
            <th class="px-3 py-2 font-medium w-[100px]">CRC状态</th>
          </tr>
        </thead>
      </table>
    </div>

    <div
      ref="tableBodyRef"
      class="flex-1 overflow-auto"
      @scroll="handleScroll"
    >
      <table class="w-full text-sm table-fixed">
        <colgroup>
          <col style="width: 120px" />
          <col style="width: 60px" />
          <col style="width: 60px" />
          <col style="width: 140px" />
          <col style="width: 80px" />
          <col style="min-width: 200px" />
          <col style="min-width: 200px" />
          <col style="width: 100px" />
        </colgroup>
        <tbody class="font-mono">
          <tr
            v-for="(packet, index) in sortedPackets"
            :key="packet.id"
            :class="[
              getRowClass(packet, index),
              'border-b border-border-color/50 hover:bg-accent-blue/10 transition-colors animate-fade-in',
            ]"
            @mouseenter="hoveredPacket = packet"
            @mouseleave="hoveredPacket = null"
          >
            <td class="px-3 py-1.5 text-text-secondary whitespace-nowrap text-xs">
              {{ formatTimestamp(packet.timestamp) }}
            </td>
            <td class="px-3 py-1.5">
              <span
                :class="[
                  'inline-block px-2 py-0.5 rounded text-xs font-medium',
                  packet.direction === 'rx'
                    ? 'bg-accent-green/20 text-accent-green'
                    : 'bg-accent-blue/20 text-accent-blue',
                ]"
              >
                {{ formatDirection(packet.direction) }}
              </span>
            </td>
            <td class="px-3 py-1.5 text-text-primary">
              {{ packet.slaveAddress }}
              <span class="text-text-muted text-xs">(0x{{ formatHex(packet.slaveAddress) }})</span>
            </td>
            <td class="px-3 py-1.5">
              <span
                :class="[
                  packet.functionCode & 0x80 ? 'text-accent-orange' : 'text-text-primary',
                ]"
              >
                {{ getFunctionCodeName(packet.functionCode) }}
              </span>
              <div class="text-text-muted text-xs">
                0x{{ formatHex(packet.functionCode) }}
              </div>
            </td>
            <td class="px-3 py-1.5 text-text-primary">
              {{ packet.dataLength }}
            </td>
            <td class="px-3 py-1.5 text-text-primary truncate" :title="formatHexArray(packet.rawData)">
              {{ formatHexArray(packet.rawData) }}
            </td>
            <td class="px-3 py-1.5 text-text-primary truncate" :title="packet.parsedDescription">
              {{ packet.parsedDescription }}
            </td>
            <td class="px-3 py-1.5">
              <span
                :class="[
                  'inline-block px-2 py-0.5 rounded text-xs font-medium',
                  packet.crcValid
                    ? 'bg-accent-green/20 text-accent-green'
                    : 'bg-accent-yellow/30 text-accent-yellow font-semibold',
                ]"
              >
                {{ packet.crcValid ? '✓ 正确' : '⚠ 校验错误' }}
              </span>
              <div
                v-if="hoveredPacket?.id === packet.id"
                class="text-text-muted text-xs mt-0.5"
              >
                接收: {{ formatCrc(packet.crcReceived) }}
                <br />
                计算: {{ formatCrc(packet.crcCalculated) }}
              </div>
            </td>
          </tr>
          <tr v-if="packets.length === 0" class="border-b border-border-color/50">
            <td colspan="8" class="px-3 py-16 text-center text-text-muted">
              <div class="flex flex-col items-center gap-2">
                <svg class="w-12 h-12 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p>暂无报文数据</p>
                <p class="text-sm">连接串口后，收到的 Modbus-RTU 报文将在此显示</p>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="absolute bottom-16 right-4">
      <button
        v-if="!autoScroll"
        class="btn btn-primary shadow-lg"
        @click="emit('update:autoScroll', true)"
      >
        滚动到底部
      </button>
    </div>
  </div>
</template>
