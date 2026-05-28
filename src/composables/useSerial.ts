import { ref, onMounted, onUnmounted, computed } from 'vue'
import type { SerialConfig, PortInfo, ModbusPacket, SerialStatus } from '../types'

export function useSerial() {
  const ports = ref<PortInfo[]>([])
  const packets = ref<ModbusPacket[]>([])
  const isConnected = ref(false)
  const currentConfig = ref<SerialConfig | null>(null)
  const errorMessage = ref<string | null>(null)
  const autoScroll = ref(true)

  const packetCount = computed(() => packets.value.length)
  const errorCount = computed(() =>
    packets.value.filter((p) => !p.crcValid).length
  )

  const status = computed<SerialStatus>(() => ({
    isConnected: isConnected.value,
    config: currentConfig.value,
    packetCount: packetCount.value,
    errorCount: errorCount.value,
  }))

  const isElectron = typeof window !== 'undefined' && window.serialAPI

  async function listPorts() {
    if (!isElectron) return
    try {
      ports.value = await window.serialAPI.listPorts()
    } catch (error) {
      console.error('Failed to list ports:', error)
    }
  }

  async function connect(config: SerialConfig): Promise<boolean> {
    if (!isElectron) return false
    try {
      const success = await window.serialAPI.connect(config)
      if (success) {
        currentConfig.value = config
      }
      return success
    } catch (error) {
      console.error('Failed to connect:', error)
      return false
    }
  }

  async function disconnect(): Promise<boolean> {
    if (!isElectron) return false
    try {
      const success = await window.serialAPI.disconnect()
      if (success) {
        currentConfig.value = null
      }
      return success
    } catch (error) {
      console.error('Failed to disconnect:', error)
      return false
    }
  }

  async function sendData(data: number[]): Promise<boolean> {
    if (!isElectron) return false
    try {
      return await window.serialAPI.sendData(data)
    } catch (error) {
      console.error('Failed to send data:', error)
      return false
    }
  }

  function clearPackets() {
    packets.value = []
  }

  function handlePacket(packet: ModbusPacket) {
    packets.value.push(packet)
    if (packets.value.length > 10000) {
      packets.value = packets.value.slice(-5000)
    }
  }

  function handleConnected(config: SerialConfig) {
    isConnected.value = true
    currentConfig.value = config
    errorMessage.value = null
  }

  function handleDisconnected() {
    isConnected.value = false
    currentConfig.value = null
  }

  function handleError(error: string) {
    errorMessage.value = error
  }

  async function initListeners() {
    if (!isElectron) return

    window.serialAPI.onPacket(handlePacket)
    window.serialAPI.onConnected(handleConnected)
    window.serialAPI.onDisconnected(handleDisconnected)
    window.serialAPI.onError(handleError)

    try {
      const status = await window.serialAPI.getStatus()
      isConnected.value = status.isConnected
      currentConfig.value = status.config
    } catch (error) {
      console.error('Failed to get status:', error)
    }
  }

  function cleanupListeners() {
    if (!isElectron) return
    window.serialAPI.removeAllListeners()
  }

  onMounted(() => {
    initListeners()
    listPorts()
  })

  onUnmounted(() => {
    cleanupListeners()
  })

  return {
    ports,
    packets,
    isConnected,
    currentConfig,
    errorMessage,
    autoScroll,
    status,
    packetCount,
    errorCount,
    listPorts,
    connect,
    disconnect,
    sendData,
    clearPackets,
  }
}
