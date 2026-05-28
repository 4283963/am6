import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SerialManager } from './serial-manager.js'
import type { SerialConfig, ModbusPacket } from './types'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const serialManager = new SerialManager()
let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    title: 'Modbus-RTU 串口调试工具',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    backgroundColor: '#0f172a',
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    serialManager.disconnect()
    app.quit()
  }
})

serialManager.on('packet', (packet: ModbusPacket) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('serial:packet', packet)
  }
})

serialManager.on('connected', (config: SerialConfig) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('serial:connected', config)
  }
})

serialManager.on('disconnected', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('serial:disconnected')
  }
})

serialManager.on('error', (error: string) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('serial:error', error)
  }
})

ipcMain.handle('serial:listPorts', async () => {
  return await serialManager.listPorts()
})

ipcMain.handle('serial:connect', async (_event, config: SerialConfig) => {
  return await serialManager.connect(config)
})

ipcMain.handle('serial:disconnect', async () => {
  return await serialManager.disconnect()
})

ipcMain.handle('serial:sendData', async (_event, data: number[]) => {
  return await serialManager.sendData(data)
})

ipcMain.handle('serial:getStatus', () => {
  return {
    isConnected: serialManager.getIsConnected(),
    config: serialManager.getConfig(),
  }
})
