import { SerialPort } from 'serialport'
import type { PortInfo } from 'serialport'
import { ModbusPacketBuffer, parseModbusRTU } from './modbus-parser.js'
import type { SerialConfig, ModbusPacket } from './types'
import { EventEmitter } from 'node:events'

export class SerialManager extends EventEmitter {
  private port: SerialPort | null = null
  private packetBuffer: ModbusPacketBuffer | null = null
  private currentConfig: SerialConfig | null = null
  private isOpen: boolean = false

  constructor() {
    super()
  }

  async listPorts(): Promise<PortInfo[]> {
    try {
      const ports = await SerialPort.list()
      return ports.map((p) => ({
        path: p.path,
        vendorId: p.vendorId ?? undefined,
        productId: p.productId ?? undefined,
        manufacturer: p.manufacturer ?? undefined,
        serialNumber: p.serialNumber ?? undefined,
      }))
    } catch (error) {
      console.error('Failed to list ports:', error)
      return []
    }
  }

  async connect(config: SerialConfig): Promise<boolean> {
    if (this.isOpen && this.port) {
      await this.disconnect()
    }

    return new Promise((resolve) => {
      try {
        this.port = new SerialPort(
          {
            path: config.path,
            baudRate: config.baudRate,
            dataBits: config.dataBits,
            stopBits: config.stopBits,
            parity: config.parity,
            autoOpen: false,
          },
          (err) => {
            if (err) {
              console.error('Failed to open port:', err)
              this.emit('error', err.message)
              resolve(false)
            }
          }
        )

        this.packetBuffer = new ModbusPacketBuffer(config.baudRate)
        this.currentConfig = config

        this.port.on('open', () => {
          this.isOpen = true
          this.emit('connected', config)
          resolve(true)
        })

        this.port.on('data', (data: Buffer) => {
          const bytes = Array.from(data)
          if (this.packetBuffer) {
            const packets = this.packetBuffer.push(bytes)
            for (const packet of packets) {
              this.emit('packet', packet)
            }
          }
        })

        this.port.on('error', (err) => {
          console.error('Serial port error:', err)
          this.emit('error', err.message)
        })

        this.port.on('close', () => {
          this.isOpen = false
          if (this.packetBuffer) {
            const packets = this.packetBuffer.flush()
            for (const packet of packets) {
              this.emit('packet', packet)
            }
          }
          this.emit('disconnected')
        })

        this.port.open()
      } catch (error) {
        console.error('Failed to create port:', error)
        this.emit('error', (error as Error).message)
        resolve(false)
      }
    })
  }

  async disconnect(): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.port || !this.isOpen) {
        resolve(true)
        return
      }

      try {
        this.port.close((err) => {
          if (err) {
            console.error('Failed to close port:', err)
            resolve(false)
          } else {
            this.port = null
            this.packetBuffer = null
            this.currentConfig = null
            this.isOpen = false
            resolve(true)
          }
        })
      } catch (error) {
        console.error('Error during disconnect:', error)
        resolve(false)
      }
    })
  }

  async sendData(data: number[]): Promise<boolean> {
    if (!this.port || !this.isOpen) {
      this.emit('error', '串口未连接')
      return false
    }

    return new Promise((resolve) => {
      try {
        const buffer = Buffer.from(data)
        this.port.write(buffer, (err) => {
          if (err) {
            console.error('Failed to write data:', err)
            this.emit('error', err.message)
            resolve(false)
          } else {
            const packet = parseModbusRTU(data, 'tx')
            if (packet) {
              this.emit('packet', packet)
            }
            resolve(true)
          }
        })
      } catch (error) {
        console.error('Error sending data:', error)
        this.emit('error', (error as Error).message)
        resolve(false)
      }
    })
  }

  getConfig(): SerialConfig | null {
    return this.currentConfig
  }

  getIsConnected(): boolean {
    return this.isOpen
  }
}
