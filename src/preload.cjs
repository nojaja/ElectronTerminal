// Exposes the IPC channels the renderer uses, and nothing else.
const { contextBridge, ipcRenderer } = require('electron')

const sendChannels = ['terminal', 'asynchronous-message']
const syncChannels = ['synchronous-message']
const receiveChannels = ['terminal', 'asynchronous-reply']

contextBridge.exposeInMainWorld('terminalApi', {
  send (channel, data) {
    if (sendChannels.includes(channel)) ipcRenderer.send(channel, data)
  },
  sendSync (channel, data) {
    if (syncChannels.includes(channel)) return ipcRenderer.sendSync(channel, data)
  },
  on (channel, listener) {
    if (receiveChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => listener(...args))
    }
  }
})
