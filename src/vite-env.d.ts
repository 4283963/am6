/// <reference types="vite/client" />

import type { SerialConfig, PortInfo, ModbusPacket } from './types'

declare global {
  interface Window {
    serialAPI: {
      listPorts: () => Promise<PortInfo[]>
      connect: (config: SerialConfig) => Promise<boolean>
      disconnect: () => Promise<boolean>
      sendData: (data: number[]) => Promise<boolean>
      getStatus: () => Promise<{ isConnected: boolean; config: SerialConfig | null }>
      onPacket: (callback: (packet: ModbusPacket) => void) => void
      onConnected: (callback: (config: SerialConfig) => void) => void
      onDisconnected: (callback: () => void) => void
      onError: (callback: (error: string) => void) => void
      removeAllListeners: () => void
    }
  }
}

export {}
