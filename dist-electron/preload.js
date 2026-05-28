import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("serialAPI", {
  listPorts: () => ipcRenderer.invoke("serial:listPorts"),
  connect: (config) => ipcRenderer.invoke("serial:connect", config),
  disconnect: () => ipcRenderer.invoke("serial:disconnect"),
  sendData: (data) => ipcRenderer.invoke("serial:sendData", data),
  getStatus: () => ipcRenderer.invoke("serial:getStatus"),
  onPacket: (callback) => {
    ipcRenderer.on("serial:packet", (_event, packet) => callback(packet));
  },
  onConnected: (callback) => {
    ipcRenderer.on("serial:connected", (_event, config) => callback(config));
  },
  onDisconnected: (callback) => {
    ipcRenderer.on("serial:disconnected", () => callback());
  },
  onError: (callback) => {
    ipcRenderer.on("serial:error", (_event, error) => callback(error));
  },
  removeAllListeners: () => {
    ipcRenderer.removeAllListeners("serial:packet");
    ipcRenderer.removeAllListeners("serial:connected");
    ipcRenderer.removeAllListeners("serial:disconnected");
    ipcRenderer.removeAllListeners("serial:error");
  }
});
//# sourceMappingURL=preload.js.map
