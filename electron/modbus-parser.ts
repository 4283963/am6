import type { ModbusPacket } from './types'
import { FUNCTION_CODE_DESCRIPTIONS } from './types'

const CRC16_TABLE: number[] = [
  0x0000, 0xc0c1, 0xc181, 0x0140, 0xc301, 0x03c0, 0x0280, 0xc241,
  0xc601, 0x06c0, 0x0780, 0xc741, 0x0500, 0xc5c1, 0xc481, 0x0440,
  0xcc01, 0x0cc0, 0x0d80, 0xcd41, 0x0f00, 0xcfc1, 0xce81, 0x0e40,
  0x0a00, 0xcac1, 0xcb81, 0x0b40, 0xc901, 0x09c0, 0x0880, 0xc841,
  0xd801, 0x18c0, 0x1980, 0xd941, 0x1b00, 0xdbc1, 0xda81, 0x1a40,
  0x1e00, 0xdec1, 0xdf81, 0x1f40, 0xdd01, 0x1dc0, 0x1c80, 0xdc41,
  0x1400, 0xd4c1, 0xd581, 0x1540, 0xd701, 0x17c0, 0x1680, 0xd641,
  0xd201, 0x12c0, 0x1380, 0xd341, 0x1100, 0xd1c1, 0xd081, 0x1040,
  0xf001, 0x30c0, 0x3180, 0xf141, 0x3300, 0xf3c1, 0xf281, 0x3240,
  0x3600, 0xf6c1, 0xf781, 0x3740, 0xf501, 0x35c0, 0x3480, 0xf441,
  0x3c00, 0xfcc1, 0xfd81, 0x3d40, 0xff01, 0x3fc0, 0x3e80, 0xfe41,
  0xfa01, 0x3ac0, 0x3b80, 0xfb41, 0x3900, 0xf9c1, 0xf881, 0x3840,
  0x2800, 0xe8c1, 0xe981, 0x2940, 0xeb01, 0x2bc0, 0x2a80, 0xea41,
  0xee01, 0x2ec0, 0x2f80, 0xef41, 0x2d00, 0xedc1, 0xec81, 0x2c40,
  0xe401, 0x24c0, 0x2580, 0xe541, 0x2700, 0xe7c1, 0xe681, 0x2640,
  0x2200, 0xe2c1, 0xe381, 0x2340, 0xe101, 0x21c0, 0x2080, 0xe041,
  0xa001, 0x60c0, 0x6180, 0xa141, 0x6300, 0xa3c1, 0xa281, 0x6240,
  0x6600, 0xa6c1, 0xa781, 0x6740, 0xa501, 0x65c0, 0x6480, 0xa441,
  0x6c00, 0xacc1, 0xad81, 0x6d40, 0xaf01, 0x6fc0, 0x6e80, 0xae41,
  0xaa01, 0x6ac0, 0x6b80, 0xab41, 0x6900, 0xa9c1, 0xa881, 0x6840,
  0x7800, 0xb8c1, 0xb981, 0x7940, 0xbb01, 0x7bc0, 0x7a80, 0xba41,
  0xbe01, 0x7ec0, 0x7f80, 0xbf41, 0x7d00, 0xbdc1, 0xbc81, 0x7c40,
  0xb401, 0x74c0, 0x7580, 0xb541, 0x7700, 0xb7c1, 0xb681, 0x7640,
  0x7200, 0xb2c1, 0xb381, 0x7340, 0xb101, 0x71c0, 0x7080, 0xb041,
  0x5000, 0x90c1, 0x9181, 0x5140, 0x9301, 0x53c0, 0x5280, 0x9241,
  0x9601, 0x56c0, 0x5780, 0x9741, 0x5500, 0x95c1, 0x9481, 0x5440,
  0x9c01, 0x5cc0, 0x5d80, 0x9d41, 0x5f00, 0x9fc1, 0x9e81, 0x5e40,
  0x5a00, 0x9ac1, 0x9b81, 0x5b40, 0x9901, 0x59c0, 0x5880, 0x9841,
  0x8801, 0x48c0, 0x4980, 0x8941, 0x4b00, 0x8bc1, 0x8a81, 0x4a40,
  0x4e00, 0x8ec1, 0x8f81, 0x4f40, 0x8d01, 0x4dc0, 0x4c80, 0x8c41,
  0x4400, 0x84c1, 0x8581, 0x4540, 0x8701, 0x47c0, 0x4680, 0x8641,
  0x8201, 0x42c0, 0x4380, 0x8341, 0x4100, 0x81c1, 0x8081, 0x4040,
]

export function calculateCRC16(data: number[]): number {
  let crc = 0xffff
  for (const byte of data) {
    const tableIndex = (crc ^ byte) & 0xff
    crc = (crc >> 8) ^ CRC16_TABLE[tableIndex]
  }
  return crc & 0xffff
}

export function parseFunctionCodeDescription(
  functionCode: number,
  data: number[]
): string {
  const baseDesc = FUNCTION_CODE_DESCRIPTIONS[functionCode] || '未知功能码'

  if (functionCode === 0x03 || functionCode === 0x04) {
    if (data.length >= 4) {
      const startAddr = (data[0] << 8) | data[1]
      const quantity = (data[2] << 8) | data[3]
      return `${baseDesc}: 起始地址=${startAddr}, 数量=${quantity}`
    }
  } else if (functionCode === 0x06) {
    if (data.length >= 4) {
      const addr = (data[0] << 8) | data[1]
      const value = (data[2] << 8) | data[3]
      return `${baseDesc}: 地址=${addr}, 值=${value}`
    }
  } else if (functionCode === 0x10) {
    if (data.length >= 5) {
      const startAddr = (data[0] << 8) | data[1]
      const quantity = (data[2] << 8) | data[3]
      return `${baseDesc}: 起始地址=${startAddr}, 数量=${quantity}`
    }
  }

  return baseDesc
}

export function parseModbusRTU(
  rawData: number[],
  direction: 'rx' | 'tx'
): ModbusPacket | null {
  if (rawData.length < 5) {
    return null
  }

  const slaveAddress = rawData[0]
  const functionCode = rawData[1]
  const dataLength = rawData.length - 5
  const data = rawData.slice(2, rawData.length - 2)
  const crcReceived = (rawData[rawData.length - 1] << 8) | rawData[rawData.length - 2]
  const crcCalculated = calculateCRC16(rawData.slice(0, rawData.length - 2))
  const crcValid = crcReceived === crcCalculated

  const isException = (functionCode & 0x80) !== 0
  let parsedDescription: string

  if (isException) {
    const baseFunctionCode = functionCode & 0x7f
    const exceptionCode = data[0]
    const exceptionDescriptions: Record<number, string> = {
      0x01: '非法功能码',
      0x02: '非法数据地址',
      0x03: '非法数据值',
      0x04: '从机设备故障',
      0x05: '确认',
      0x06: '从机设备忙碌',
      0x08: '存储奇偶校验错误',
      0x0a: '网关路径不可用',
      0x0b: '网关目标设备响应失败',
    }
    const exceptionDesc = exceptionDescriptions[exceptionCode] || '未知异常'
    parsedDescription = `异常响应: ${FUNCTION_CODE_DESCRIPTIONS[baseFunctionCode] || '功能码'} - ${exceptionDesc}`
  } else {
    parsedDescription = parseFunctionCodeDescription(functionCode, data)
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    direction,
    rawData: [...rawData],
    slaveAddress,
    functionCode,
    dataLength,
    data,
    crcReceived,
    crcCalculated,
    crcValid,
    parsedDescription,
  }
}

export class ModbusPacketBuffer {
  private buffer: number[] = []
  private lastReceiveTime: number = 0
  private silenceThreshold: number = 3.5

  constructor(baudRate: number) {
    this.updateSilenceThreshold(baudRate)
  }

  updateSilenceThreshold(baudRate: number) {
    const charTimeMs = (11 * 1000) / baudRate
    this.silenceThreshold = charTimeMs * 3.5
  }

  push(bytes: number[]): ModbusPacket[] {
    const now = Date.now()
    const packets: ModbusPacket[] = []

    if (
      this.buffer.length > 0 &&
      now - this.lastReceiveTime > this.silenceThreshold
    ) {
      const packet = parseModbusRTU(this.buffer, 'rx')
      if (packet) {
        packets.push(packet)
      }
      this.buffer = []
    }

    this.buffer.push(...bytes)
    this.lastReceiveTime = now

    if (this.buffer.length >= 5) {
      const expectedLength = this.getExpectedPacketLength(this.buffer)
      if (expectedLength > 0 && this.buffer.length >= expectedLength) {
        const frameBytes = this.buffer.slice(0, expectedLength)
        const packet = parseModbusRTU(frameBytes, 'rx')
        if (packet) {
          packets.push(packet)
        }
        this.buffer = this.buffer.slice(expectedLength)
      }
    }

    return packets
  }

  private getExpectedPacketLength(buffer: number[]): number {
    if (buffer.length < 3) return 0

    const functionCode = buffer[1]
    const isException = (functionCode & 0x80) !== 0

    if (isException) {
      return 5
    }

    switch (functionCode) {
      case 0x01:
      case 0x02:
      case 0x03:
      case 0x04:
        if (buffer.length >= 3) {
          const byteCount = buffer[2]
          return 5 + byteCount
        }
        break
      case 0x05:
      case 0x06:
        return 8
      case 0x0F:
      case 0x10:
        if (buffer.length >= 6) {
          const byteCount = buffer[5]
          return 6 + byteCount + 2
        }
        break
      default:
        return 0
    }

    return 0
  }

  flush(): ModbusPacket[] {
    const packets: ModbusPacket[] = []
    if (this.buffer.length >= 5) {
      const packet = parseModbusRTU(this.buffer, 'rx')
      if (packet) {
        packets.push(packet)
      }
    }
    this.buffer = []
    return packets
  }

  clear() {
    this.buffer = []
  }
}
