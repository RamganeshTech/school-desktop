import { app, shell, BrowserWindow, ipcMain, protocol } from 'electron'
import path, { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { initDatabase } from './db/initDb'
import { registerSchoolIpc } from './ipc/schoolIpc'
import { registerClassIpc } from './ipc/classIpc'
import { registerSectionIpc } from './ipc/sectionIpc'
import { registerDialogIpc } from './ipc/dialogIpc'
import { registerUserIpc } from './ipc/userIpc'
import { registerAuthIpc } from './ipc/authIpc'
// import { pathToFileURL } from 'url'
import { registerAdmissionBookIpc } from './ipc/admission_ipc/admissionBookIpc'
import { registerAdmissionFormIpc } from './ipc/admission_ipc/admissionFormIpc'
import { registerStudentIPC } from './ipc/studentIpc'
import { registerStudentRecordIPC } from './ipc/studentRecordIPC'
import { registerBillBookIPC } from './ipc/bill_book/billBookIPC'
import { registerBillRecordIPC } from './ipc/bill_book/billRecordIPC'
import { registerFeeTransactionIPC } from './ipc/feeTransactionIPC'
import { registerFeeStructureConfigIPC } from './ipc/fee_structure/feeStructureConfigIPC'
import { registerFeeStructureIPC } from './ipc/fee_structure/feeStructureIPC'
import { registerFeeReportIPC } from './ipc/feeReportIPC'
// import { fixAdmissionTables } from './fixAdmissionTables'
import fs from 'fs'
import { registerFinanceLedgerIPC } from './ipc/financeLedgerIPc'
import { registerGlobalSearchIPC } from './ipc/globalSearchIPC'
import { registerEmployeeProfileIpc } from './ipc/employeeProfileIpc'
import { registerBusIPC } from './ipc/bus/busIPC'
import { registerBusRouteIPC } from './ipc/bus/busRouteIPC'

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
      standard: false,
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
  registerFeeReportIPC()
  registerFinanceLedgerIPC()
  registerEmployeeProfileIpc()
  registerGlobalSearchIPC()
  registerBusIPC()
  registerBusRouteIPC()
  registerDialogIpc()



// Add this alongside your other IPC handlers
ipcMain.handle('system:openPath', async (_event, filePath: string) => {
    // shell.openPath asks the OS to open the file in its default program
    const errorMessage = await shell.openPath(filePath)
    if (errorMessage) {
        console.error('Failed to open file:', errorMessage)
        throw new Error(errorMessage)
    }
    return { ok: true }
})


  // Register handler BEFORE creating window
  // protocol.handle('media', async (request) => {
  //   try {
  //     const cleanUrl = request.url.split('?')[0]

  //     // 1. Strip the protocol name, leaving the absolute path intact
  //     let filePath = cleanUrl.replace(/^media:\/\//i, '')

  //     // 2. Fix Windows pathing (remove the extra leading slash if it's '/C:/...')
  //     if (process.platform === 'win32' && filePath.startsWith('/')) {
  //       filePath = filePath.slice(1)
  //     }

  //     // 3. Decode URI components (handles spaces like 'Prabhu%20Kumar')
  //     const absolutePath = decodeURIComponent(filePath)

  //     // 4. Stream the file
  //     return net.fetch(pathToFileURL(absolutePath).toString())
  //   } catch (error) {
  //     console.error('Failed to load media file:', error)
  //     return new Response('File not found', { status: 404 })
  //   }
  // })


  protocol.handle('media', async (request) => {
    try {
      // 1. Strip query string (e.g. ?t=1787923708161)
      const urlWithoutQuery = request.url.split('?')[0]

      // 2. Strip "media://" or "media:///" prefix
      let filePath = urlWithoutQuery.replace(/^media:\/\/+/i, '')

      // 3. Decode URI components (e.g., Prabhu%20Kumar -> Prabhu Kumar)
      filePath = decodeURIComponent(filePath)

      // 4. Fix Windows path if it received /C:/ or c/
      if (process.platform === 'win32') {
        // Remove leading slash if present (/C:/ -> C:/)
        if (filePath.startsWith('/')) {
          filePath = filePath.slice(1)
        }
        // If Chromium turned 'C:' into 'c/', restore the colon
        if (/^[a-zA-Z]\//.test(filePath)) {
          filePath = filePath.charAt(0).toUpperCase() + ':' + filePath.slice(1)
        }
      }

      filePath = path.normalize(filePath)

      // 5. Verify file exists on disk
      if (!fs.existsSync(filePath)) {
        console.error('[media protocol] File does not exist on disk:', filePath)
        return new Response('File not found', { status: 404 })
      }

      // 6. Read and serve binary data directly
      const buffer = await fs.promises.readFile(filePath)

      // Determine MIME type based on extension
      const ext = path.extname(filePath).toLowerCase()
      const mimeTypes: Record<string, string> = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.gif': 'image/gif'
      }
      const contentType = mimeTypes[ext] || 'application/octet-stream'

      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache'
        }
      })
    } catch (error) {
      console.error('[media protocol] Error loading file:', error)
      return new Response('Internal Server Error', { status: 500 })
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
