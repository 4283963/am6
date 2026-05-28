var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { app, BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SerialPort } from "serialport";
import { EventEmitter } from "node:events";
const FUNCTION_CODE_DESCRIPTIONS = {
  1: "读线圈状态",
  2: "读离散输入状态",
  3: "读保持寄存器",
  4: "读输入寄存器",
  5: "写单个线圈",
  6: "写单个寄存器",
  15: "写多个线圈",
  16: "写多个寄存器",
  17: "报告从机标识"
};
const CRC16_TABLE = [
  0,
  49345,
  49537,
  320,
  49921,
  960,
  640,
  49729,
  50689,
  1728,
  1920,
  51009,
  1280,
  50625,
  50305,
  1088,
  52225,
  3264,
  3456,
  52545,
  3840,
  53185,
  52865,
  3648,
  2560,
  51905,
  52097,
  2880,
  51457,
  2496,
  2176,
  51265,
  55297,
  6336,
  6528,
  55617,
  6912,
  56257,
  55937,
  6720,
  7680,
  57025,
  57217,
  8e3,
  56577,
  7616,
  7296,
  56385,
  5120,
  54465,
  54657,
  5440,
  55041,
  6080,
  5760,
  54849,
  53761,
  4800,
  4992,
  54081,
  4352,
  53697,
  53377,
  4160,
  61441,
  12480,
  12672,
  61761,
  13056,
  62401,
  62081,
  12864,
  13824,
  63169,
  63361,
  14144,
  62721,
  13760,
  13440,
  62529,
  15360,
  64705,
  64897,
  15680,
  65281,
  16320,
  16e3,
  65089,
  64001,
  15040,
  15232,
  64321,
  14592,
  63937,
  63617,
  14400,
  10240,
  59585,
  59777,
  10560,
  60161,
  11200,
  10880,
  59969,
  60929,
  11968,
  12160,
  61249,
  11520,
  60865,
  60545,
  11328,
  58369,
  9408,
  9600,
  58689,
  9984,
  59329,
  59009,
  9792,
  8704,
  58049,
  58241,
  9024,
  57601,
  8640,
  8320,
  57409,
  40961,
  24768,
  24960,
  41281,
  25344,
  41921,
  41601,
  25152,
  26112,
  42689,
  42881,
  26432,
  42241,
  26048,
  25728,
  42049,
  27648,
  44225,
  44417,
  27968,
  44801,
  28608,
  28288,
  44609,
  43521,
  27328,
  27520,
  43841,
  26880,
  43457,
  43137,
  26688,
  30720,
  47297,
  47489,
  31040,
  47873,
  31680,
  31360,
  47681,
  48641,
  32448,
  32640,
  48961,
  32e3,
  48577,
  48257,
  31808,
  46081,
  29888,
  30080,
  46401,
  30464,
  47041,
  46721,
  30272,
  29184,
  45761,
  45953,
  29504,
  45313,
  29120,
  28800,
  45121,
  20480,
  37057,
  37249,
  20800,
  37633,
  21440,
  21120,
  37441,
  38401,
  22208,
  22400,
  38721,
  21760,
  38337,
  38017,
  21568,
  39937,
  23744,
  23936,
  40257,
  24320,
  40897,
  40577,
  24128,
  23040,
  39617,
  39809,
  23360,
  39169,
  22976,
  22656,
  38977,
  34817,
  18624,
  18816,
  35137,
  19200,
  35777,
  35457,
  19008,
  19968,
  36545,
  36737,
  20288,
  36097,
  19904,
  19584,
  35905,
  17408,
  33985,
  34177,
  17728,
  34561,
  18368,
  18048,
  34369,
  33281,
  17088,
  17280,
  33601,
  16640,
  33217,
  32897,
  16448
];
function calculateCRC16(data) {
  let crc = 65535;
  for (const byte of data) {
    const tableIndex = (crc ^ byte) & 255;
    crc = crc >> 8 ^ CRC16_TABLE[tableIndex];
  }
  return crc & 65535;
}
function parseFunctionCodeDescription(functionCode, data) {
  const baseDesc = FUNCTION_CODE_DESCRIPTIONS[functionCode] || "未知功能码";
  if (functionCode === 3 || functionCode === 4) {
    if (data.length >= 4) {
      const startAddr = data[0] << 8 | data[1];
      const quantity = data[2] << 8 | data[3];
      return `${baseDesc}: 起始地址=${startAddr}, 数量=${quantity}`;
    }
  } else if (functionCode === 6) {
    if (data.length >= 4) {
      const addr = data[0] << 8 | data[1];
      const value = data[2] << 8 | data[3];
      return `${baseDesc}: 地址=${addr}, 值=${value}`;
    }
  } else if (functionCode === 16) {
    if (data.length >= 5) {
      const startAddr = data[0] << 8 | data[1];
      const quantity = data[2] << 8 | data[3];
      return `${baseDesc}: 起始地址=${startAddr}, 数量=${quantity}`;
    }
  }
  return baseDesc;
}
function parseModbusRTU(rawData, direction) {
  if (rawData.length < 5) {
    return null;
  }
  const slaveAddress = rawData[0];
  const functionCode = rawData[1];
  const dataLength = rawData.length - 5;
  const data = rawData.slice(2, rawData.length - 2);
  const crcReceived = rawData[rawData.length - 1] << 8 | rawData[rawData.length - 2];
  const crcCalculated = calculateCRC16(rawData.slice(0, rawData.length - 2));
  const crcValid = crcReceived === crcCalculated;
  const isException = (functionCode & 128) !== 0;
  let parsedDescription;
  if (isException) {
    const baseFunctionCode = functionCode & 127;
    const exceptionCode = data[0];
    const exceptionDescriptions = {
      1: "非法功能码",
      2: "非法数据地址",
      3: "非法数据值",
      4: "从机设备故障",
      5: "确认",
      6: "从机设备忙碌",
      8: "存储奇偶校验错误",
      10: "网关路径不可用",
      11: "网关目标设备响应失败"
    };
    const exceptionDesc = exceptionDescriptions[exceptionCode] || "未知异常";
    parsedDescription = `异常响应: ${FUNCTION_CODE_DESCRIPTIONS[baseFunctionCode] || "功能码"} - ${exceptionDesc}`;
  } else {
    parsedDescription = parseFunctionCodeDescription(functionCode, data);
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
    parsedDescription
  };
}
class ModbusPacketBuffer {
  constructor(baudRate) {
    __publicField(this, "buffer", []);
    __publicField(this, "lastReceiveTime", 0);
    __publicField(this, "silenceThreshold", 3.5);
    this.updateSilenceThreshold(baudRate);
  }
  updateSilenceThreshold(baudRate) {
    const charTimeMs = 11 * 1e3 / baudRate;
    this.silenceThreshold = charTimeMs * 3.5;
  }
  push(bytes) {
    const now = Date.now();
    const packets = [];
    if (this.buffer.length > 0 && now - this.lastReceiveTime > this.silenceThreshold) {
      const packet = parseModbusRTU(this.buffer, "rx");
      if (packet) {
        packets.push(packet);
      }
      this.buffer = [];
    }
    this.buffer.push(...bytes);
    this.lastReceiveTime = now;
    if (this.buffer.length >= 5) {
      const expectedLength = this.getExpectedPacketLength(this.buffer);
      if (expectedLength > 0 && this.buffer.length >= expectedLength) {
        const frameBytes = this.buffer.slice(0, expectedLength);
        const packet = parseModbusRTU(frameBytes, "rx");
        if (packet) {
          packets.push(packet);
        }
        this.buffer = this.buffer.slice(expectedLength);
      }
    }
    return packets;
  }
  getExpectedPacketLength(buffer) {
    if (buffer.length < 3) return 0;
    const functionCode = buffer[1];
    const isException = (functionCode & 128) !== 0;
    if (isException) {
      return 5;
    }
    switch (functionCode) {
      case 1:
      case 2:
      case 3:
      case 4:
        if (buffer.length >= 3) {
          const byteCount = buffer[2];
          return 5 + byteCount;
        }
        break;
      case 5:
      case 6:
        return 8;
      case 15:
      case 16:
        if (buffer.length >= 6) {
          const byteCount = buffer[5];
          return 6 + byteCount + 2;
        }
        break;
      default:
        return 0;
    }
    return 0;
  }
  flush() {
    const packets = [];
    if (this.buffer.length >= 5) {
      const packet = parseModbusRTU(this.buffer, "rx");
      if (packet) {
        packets.push(packet);
      }
    }
    this.buffer = [];
    return packets;
  }
  clear() {
    this.buffer = [];
  }
}
class SerialManager extends EventEmitter {
  constructor() {
    super();
    __publicField(this, "port", null);
    __publicField(this, "packetBuffer", null);
    __publicField(this, "currentConfig", null);
    __publicField(this, "isOpen", false);
  }
  async listPorts() {
    try {
      const ports = await SerialPort.list();
      return ports.map((p) => ({
        path: p.path,
        vendorId: p.vendorId ?? void 0,
        productId: p.productId ?? void 0,
        manufacturer: p.manufacturer ?? void 0,
        serialNumber: p.serialNumber ?? void 0
      }));
    } catch (error) {
      console.error("Failed to list ports:", error);
      return [];
    }
  }
  async connect(config) {
    if (this.isOpen && this.port) {
      await this.disconnect();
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
            autoOpen: false
          },
          (err) => {
            if (err) {
              console.error("Failed to open port:", err);
              this.emit("error", err.message);
              resolve(false);
            }
          }
        );
        this.packetBuffer = new ModbusPacketBuffer(config.baudRate);
        this.currentConfig = config;
        this.port.on("open", () => {
          this.isOpen = true;
          this.emit("connected", config);
          resolve(true);
        });
        this.port.on("data", (data) => {
          const bytes = Array.from(data);
          if (this.packetBuffer) {
            const packets = this.packetBuffer.push(bytes);
            for (const packet of packets) {
              this.emit("packet", packet);
            }
          }
        });
        this.port.on("error", (err) => {
          console.error("Serial port error:", err);
          this.emit("error", err.message);
        });
        this.port.on("close", () => {
          this.isOpen = false;
          if (this.packetBuffer) {
            const packets = this.packetBuffer.flush();
            for (const packet of packets) {
              this.emit("packet", packet);
            }
          }
          this.emit("disconnected");
        });
        this.port.open();
      } catch (error) {
        console.error("Failed to create port:", error);
        this.emit("error", error.message);
        resolve(false);
      }
    });
  }
  async disconnect() {
    return new Promise((resolve) => {
      if (!this.port || !this.isOpen) {
        resolve(true);
        return;
      }
      try {
        this.port.close((err) => {
          if (err) {
            console.error("Failed to close port:", err);
            resolve(false);
          } else {
            this.port = null;
            this.packetBuffer = null;
            this.currentConfig = null;
            this.isOpen = false;
            resolve(true);
          }
        });
      } catch (error) {
        console.error("Error during disconnect:", error);
        resolve(false);
      }
    });
  }
  async sendData(data) {
    if (!this.port || !this.isOpen) {
      this.emit("error", "串口未连接");
      return false;
    }
    return new Promise((resolve) => {
      try {
        const buffer = Buffer.from(data);
        this.port.write(buffer, (err) => {
          if (err) {
            console.error("Failed to write data:", err);
            this.emit("error", err.message);
            resolve(false);
          } else {
            const packet = parseModbusRTU(data, "tx");
            if (packet) {
              this.emit("packet", packet);
            }
            resolve(true);
          }
        });
      } catch (error) {
        console.error("Error sending data:", error);
        this.emit("error", error.message);
        resolve(false);
      }
    });
  }
  getConfig() {
    return this.currentConfig;
  }
  getIsConnected() {
    return this.isOpen;
  }
}
const __filename$1 = fileURLToPath(import.meta.url);
const __dirname$1 = path.dirname(__filename$1);
const serialManager = new SerialManager();
let mainWindow = null;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    title: "Modbus-RTU 串口调试工具",
    webPreferences: {
      preload: path.join(__dirname$1, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    backgroundColor: "#0f172a"
  });
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname$1, "../dist/index.html"));
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    serialManager.disconnect();
    app.quit();
  }
});
serialManager.on("packet", (packet) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("serial:packet", packet);
  }
});
serialManager.on("connected", (config) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("serial:connected", config);
  }
});
serialManager.on("disconnected", () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("serial:disconnected");
  }
});
serialManager.on("error", (error) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("serial:error", error);
  }
});
ipcMain.handle("serial:listPorts", async () => {
  return await serialManager.listPorts();
});
ipcMain.handle("serial:connect", async (_event, config) => {
  return await serialManager.connect(config);
});
ipcMain.handle("serial:disconnect", async () => {
  return await serialManager.disconnect();
});
ipcMain.handle("serial:sendData", async (_event, data) => {
  return await serialManager.sendData(data);
});
ipcMain.handle("serial:getStatus", () => {
  return {
    isConnected: serialManager.getIsConnected(),
    config: serialManager.getConfig()
  };
});
//# sourceMappingURL=main.js.map
