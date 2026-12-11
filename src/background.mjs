import { app, BrowserWindow, ipcMain } from 'electron'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import iconv from 'iconv-lite'
import fixPath from 'fix-path'

fixPath()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Root of the app (app.asar when packaged). This file lives in its src/ folder.
const appRoot = path.join(__dirname, '..')
const isDevelopment = !app.isPackaged

// Keep a global reference of the window object, if you don't, the window will
// be closed automatically when the JavaScript object is garbage collected.
let win
let child

function createWindow () {
  // Create the browser window.
  win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      // The renderer talks to this process only through the API in preload.cjs.
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    // Load the url of the dev server if in development mode
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    // Load the index.html built by Vite
    win.loadFile(path.join(appRoot, 'dist', 'index.html'))
  }

  win.on('closed', () => {
    win = null
  })

  win.webContents.on('did-finish-load', () => {
    let command = 'cmd'
    let args = []

    console.log('path:' + path.dirname(appRoot))

    child = spawn(command, args, {
      cwd: path.dirname(appRoot),
      stdio: ['pipe', 'pipe', 'pipe'],
      env: process.env
    })

    child.stdout.on('data', buffer => {
      if (process.platform === 'win32') {
        buffer = iconv.decode(buffer, 'windows-31j')
      }
      console.log(buffer.toString())
      win.webContents.send('terminal', buffer.toString())
    })

    child.stderr.on('data', buffer => {
      if (process.platform === 'win32') {
        buffer = iconv.decode(buffer, 'windows-31j')
      }
      console.log(buffer.toString())
      win.webContents.send('terminal', buffer.toString())
    })
    child.on('exit', (code, signal) => {
      console.log('Task exit', command, args, 'code:', code, 'signal:', signal)
    })

    child.on('error', error => {
      console.error(error)
      win.webContents.send('terminal', error.message.toString())
    })

    child.on('close', (code) => {
      console.log('pid:' + child.pid)
      console.log(`child process exited with code ${code}`)
    })

    win.webContents.send('terminal', '__dirname:' + appRoot)
  })
}

// Quit when all windows are closed.
app.on('window-all-closed', () => {
  // On macOS it is common for applications and their menu bar
  // to stay active until the user quits explicitly with Cmd + Q
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  // On macOS it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (win === null) {
    createWindow()
  }
})

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  createWindow()
})

ipcMain.on('terminal', (event, arg) => {
  console.log(arg)
  let _ev = JSON.parse(arg)
  process.stdout.write(_ev.key)
  if (!child || !child.stdin.writable) return
  child.stdin.write(_ev.key)
  if (_ev.key === '\r') {
    child.stdin.write('\n')
    console.log('pid:' + child.pid)
  }
})

ipcMain.on('asynchronous-message', (event, arg) => {
  console.log(arg) // prints "ping"
  event.reply('terminal', 'pong')
})

ipcMain.on('synchronous-message', (event, arg) => {
  console.log(arg) // prints "ping"
  event.returnValue = 'pong'
})

// Exit cleanly on request from parent process in development mode.
if (isDevelopment) {
  if (process.platform === 'win32') {
    process.on('message', data => {
      if (data === 'graceful-exit') {
        app.quit()
      }
    })
  } else {
    process.on('SIGTERM', () => {
      app.quit()
    })
  }
}
