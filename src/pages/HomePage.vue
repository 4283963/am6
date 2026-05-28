<script setup lang="ts">
import { useSerial } from '../composables/useSerial'
import SerialToolbar from '../components/SerialToolbar.vue'
import PacketTable from '../components/PacketTable.vue'
import StatusBar from '../components/StatusBar.vue'
import type { SerialConfig } from '../types'

const {
  ports,
  packets,
  isConnected,
  currentConfig,
  errorMessage,
  autoScroll,
  status,
  listPorts,
  connect,
  disconnect,
  sendData,
  clearPackets,
} = useSerial()

function handleConnect(config: SerialConfig) {
  connect(config)
}

function handleDisconnect() {
  disconnect()
}

function handleSendData(data: number[]) {
  sendData(data)
}

function handleRefresh() {
  listPorts()
}

function handleClear() {
  clearPackets()
}
</script>

<template>
  <div class="h-full flex flex-col bg-bg-primary">
    <SerialToolbar
      :ports="ports"
      :is-connected="isConnected"
      :current-config="currentConfig"
      @refresh="handleRefresh"
      @connect="handleConnect"
      @disconnect="handleDisconnect"
      @clear="handleClear"
      @send-data="handleSendData"
    />

    <div class="flex-1 relative overflow-hidden">
      <PacketTable
        :packets="packets"
        v-model:auto-scroll="autoScroll"
      />
    </div>

    <StatusBar
      :status="status"
      :error-message="errorMessage"
    />
  </div>
</template>
