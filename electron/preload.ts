import { contextBridge, ipcRenderer } from 'electron'
import type { SerialConfig, PortInfo, ModbusPacket } from './types'

contextBridge.exposeInMainWorld('serialAPI', {
  listPorts: (): Promise<PortInfo[]> => ipcRenderer.invoke('serial:listPorts'),
  connect: (config: SerialConfig): Promise<boolean> =>
    ipcRenderer.invoke('serial:connect', config),
  disconnect: (): Promise<boolean> =>
    ipcRenderer.invoke('serial:disconnect'),
  sendData: (data: number[]): Promise<boolean> =>
    ipcRenderer.invoke('serial:sendData', data),
  getStatus: (): Promise<{ isConnected: boolean; config: SerialConfig | null }> =>
    ipcRenderer.invoke('serial:getStatus'),

  onPacket: (callback: (packet: ModbusPacket) => void) => {
    ipcRenderer.on('serial:packet', (_event, packet) => callback(packet))
  },
  onConnected: (callback: (config: SerialConfig) => void) => {
    ipcRenderer.on('serial:connected', (_event, config) => callback(config))
  },
  onDisconnected: (callback: () => void) => {
    ipcRenderer.on('serial:disconnected', () => callback())
  },
  onError: (callback: (error: string) => void) => {
    ipcRenderer.on('serial:error', (_event, error) => callback(error))
  },

  removeAllListeners: () => {
    ipcRenderer.removeAllListeners('serial:packet')
    ipcRenderer.removeAllListeners('serial:connected')
    ipcRenderer.removeAllListeners('serial:disconnected')
    ipcRenderer.removeAllListeners('serial:error')
  },
})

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
