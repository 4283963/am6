export interface SerialConfig {
  path: string
  baudRate: number
  dataBits: 5 | 6 | 7 | 8
  stopBits: 1 | 2
  parity: 'none' | 'even' | 'odd'
}

export interface PortInfo {
  path: string
  vendorId?: string
  productId?: string
  manufacturer?: string
  serialNumber?: string
}

export interface ModbusPacket {
  id: string
  timestamp: number
  direction: 'rx' | 'tx'
  rawData: number[]
  slaveAddress: number
  functionCode: number
  dataLength: number
  data: number[]
  crcReceived: number
  crcCalculated: number
  crcValid: boolean
  parsedDescription: string
}

export interface SerialStatus {
  isConnected: boolean
  config: SerialConfig | null
  packetCount: number
  errorCount: number
}

export const FUNCTION_CODE_DESCRIPTIONS: Record<number, string> = {
  0x01: '读线圈状态',
  0x02: '读离散输入状态',
  0x03: '读保持寄存器',
  0x04: '读输入寄存器',
  0x05: '写单个线圈',
  0x06: '写单个寄存器',
  0x0F: '写多个线圈',
  0x10: '写多个寄存器',
  0x11: '报告从机标识',
}
