## 1. 架构设计

```mermaid
graph TD
    subgraph "Electron 主进程"
        A["串口管理模块 (serialport)"]
        B["Modbus-RTU 解析引擎"]
        C["IPC 通信主进程端"]
    end
    subgraph "Electron 渲染进程 (Vue3)"
        D["Vue 组件层"]
        E["响应式状态管理"]
        F["IPC 通信渲染进程端"]
    end
    A -->|"原始字节流"| B
    B -->|"解析后报文"| C
    C -->|"IPC 通道"| F
    F -->|"推送数据"| E
    E -->|"驱动"| D
    D -->|"用户操作"| F
    F -->|"IPC 通道"| C
    C -->|"控制指令"| A
```

## 2. 技术描述

- **前端框架**: Vue 3 + TypeScript + Composition API
- **桌面框架**: Electron 28.x
- **构建工具**: Vite 5.x + vite-plugin-electron
- **样式方案**: TailwindCSS 3.x
- **串口通信**: serialport 12.x (Node.js 原生模块)
- **状态管理**: Vue 3 响应式 API (ref/reactive)
- **图标库**: lucide-vue-next

## 3. 数据模型

### 3.1 Modbus-RTU 帧结构

| 字段 | 长度 (字节) | 说明 |
|------|------------|------|
| 站号 (Slave Address) | 1 | 0-247，0 为广播地址 |
| 功能码 (Function Code) | 1 | 1-127 标准功能码 |
| 数据 (Data) | N | 变长数据域 |
| CRC 校验 | 2 | CRC16-Modbus，低字节在前 |

### 3.2 解析后报文数据结构

```typescript
interface ModbusPacket {
  id: string;
  timestamp: Date;
  direction: 'rx' | 'tx';
  rawData: number[];
  slaveAddress: number;
  functionCode: number;
  dataLength: number;
  data: number[];
  crcReceived: number;
  crcCalculated: number;
  crcValid: boolean;
  parsedDescription: string;
}
```

### 3.3 串口配置数据结构

```typescript
interface SerialConfig {
  path: string;
  baudRate: number;
  dataBits: 5 | 6 | 7 | 8;
  stopBits: 1 | 2;
  parity: 'none' | 'even' | 'odd';
}
```

## 4. IPC 通信定义

### 4.1 主进程 → 渲染进程

| 通道名 | 数据类型 | 说明 |
|--------|----------|------|
| `serial:packet` | `ModbusPacket` | 推送新解析的报文 |
| `serial:ports` | `PortInfo[]` | 推送可用串口列表 |
| `serial:connected` | `SerialConfig` | 串口连接成功通知 |
| `serial:disconnected` | `void` | 串口断开通知 |
| `serial:error` | `string` | 串口错误通知 |

### 4.2 渲染进程 → 主进程

| 通道名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| `serial:listPorts` | void | `PortInfo[]` | 请求扫描串口列表 |
| `serial:connect` | `SerialConfig` | `boolean` | 请求连接串口 |
| `serial:disconnect` | void | `boolean` | 请求断开串口 |
| `serial:clearPackets` | void | `void` | 清空报文缓冲区 |

## 5. 目录结构

```
am6/
├── electron/
│   ├── main.ts              # Electron 主进程入口
│   ├── preload.ts           # 预加载脚本，暴露安全 API
│   ├── serial-manager.ts    # 串口管理模块
│   └── modbus-parser.ts     # Modbus-RTU 解析引擎
├── src/
│   ├── main.ts              # Vue 应用入口
│   ├── App.vue              # 根组件
│   ├── components/
│   │   ├── SerialToolbar.vue    # 顶部工具栏
│   │   ├── PacketTable.vue      # 报文表格组件
│   │   └── StatusBar.vue        # 底部状态栏
│   ├── composables/
│   │   └── useSerial.ts         # 串口通信 composable
│   ├── types/
│   │   └── index.ts             # 类型定义
│   └── utils/
│       └── format.ts            # 格式化工具函数
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```
