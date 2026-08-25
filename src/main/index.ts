import { app, shell, BrowserWindow, ipcMain, protocol, net } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { initDatabase } from './db/initDb'
import { registerSchoolIpc } from './ipc/schoolIpc'
import { registerClassIpc } from './ipc/classIpc'
import { registerSectionIpc } from './ipc/sectionIpc'
import { registerDialogIpc } from './ipc/dialogIpc'
import { registerUserIpc } from './ipc/userIpc'
import { registerAuthIpc } from './ipc/authIpc'
import { pathToFileURL } from 'url'
import { registerAdmissionBookIpc } from './ipc/admission_ipc/admissionBookIpc'
import { registerAdmissionFormIpc } from './ipc/admission_ipc/admissionFormIpc'
import { registerStudentIPC } from './ipc/studentIpc'
import { registerStudentRecordIPC } from './ipc/studentRecordIPC'
import { registerBillBookIPC } from './ipc/bill_book/billBookIPC'
import { registerBillRecordIPC } from './ipc/bill_book/billRecordIPC'
import { registerFeeTransactionIPC } from './ipc/feeTransactionIPC'
import { registerFeeStructureConfigIPC } from './ipc/fee_structure/feeStructureConfigIPC'
import { registerFeeStructureIPC } from './ipc/fee_structure/feeStructureIPC'
// import { fixAdmissionTables } from './fixAdmissionTables'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({  // BrowserWindow is a constructor whicch isused to manage the window of the desktop
    width: 900,
    height: 670,
    show: false, //Keeps the window hidden until the HTML/React code is fully loaded, preventing a white blank flash upon launch.
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {    // Injects the preload/index.js script before any React code runs, safely exposing window.api so React can talk to Node.js.
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {  //As soon as the page finishes initial rendering, makes the window visible smoothly.
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}


// Register protocol privilege before app is ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'media',
    privileges: {
      secure: true,
      supportFetchAPI: true,
      standard: true,
      bypassCSP: true,
      stream: true
    }
  }
])

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // fixAdmissionTables()   // ← add this ONE line, temporarily

  initDatabase()
  // initDatabase() is a Database Connection (mongoose.connect)
  // Ensures all your SQLite tables are ready on disk before any user action happens.

  registerSchoolIpc() // all these  are like the app.use("/api/school") base paths
  registerClassIpc()
  registerSectionIpc()
  registerUserIpc()
  registerAuthIpc()
  registerAdmissionBookIpc() // ← Add here
  registerAdmissionFormIpc() // ← Add here
  registerStudentIPC() // ← Add here
  registerStudentRecordIPC() // ← Add here
  registerFeeStructureConfigIPC()
  registerFeeStructureIPC()
  registerBillBookIPC()
  registerBillRecordIPC()
  registerFeeTransactionIPC()
  registerDialogIpc()


  // Register handler BEFORE creating window
  protocol.handle('media', (request) => {
    try {
      // 1. Strip out query params like '?t=12345'
      const cleanUrl = request.url.split('?')[0]

      // 2. Remove 'media://' or 'media:///' prefix
      let filePath = cleanUrl.replace(/^media:\/\/+/i, '')

      // 3. Decode URI components (handles spaces like 'Prabhu%20Kumar')
      filePath = decodeURIComponent(filePath)

      // 4. On Windows, ensure it starts cleanly with 'C:/' or 'C:\'
      return net.fetch(pathToFileURL(filePath).toString())
    } catch (error) {
      console.error('Failed to load media file:', error)
      return new Response('File not found', { status: 404 })
    }
  })

  createWindow()
  //   this createWindow() Server Ready / Port Listen (app.listen())
  // Opens the React browser window only after all DB tables and routes are fully registered and ready.

  // protocol.handle('media', (request) => {
  //   // Strip "media://" and decode path
  //   const filePath = decodeURI(request.url.slice('media://'.length))
  //   return net.fetch(pathToFileURL(filePath).toString())
  // })

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})





// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})



// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
