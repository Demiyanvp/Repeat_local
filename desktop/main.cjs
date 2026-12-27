const path = require("node:path");
const { app, BrowserWindow, ipcMain, shell } = require("electron");
const { autoUpdater } = require("electron-updater");

/* One stable Chromium profile for every installer update. Progress lives here,
   outside the application directory that NSIS replaces during an update. */
app.setPath("userData", path.join(app.getPath("appData"), "Repet11"));
app.setAppUserModelId("ru.repet11.desktop");

let mainWindow = null;
let updateDownloaded = false;
let lastUpdateStatus = { state: "idle", message: "Проверку обновлений можно запустить вручную." };

function sendUpdateStatus(state, details = {}) {
  lastUpdateStatus = { state, ...details };
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("updates:status", lastUpdateStatus);
  }
}

function safeUpdateError(error) {
  const message = error && error.message ? String(error.message) : "Не удалось проверить обновления.";
  return message.replace(/[\r\n]+/g, " ").slice(0, 240);
}

function createWindow() {
  const indexPath = app.isPackaged
    ? path.join(process.resourcesPath, "www", "index.html")
    : path.join(__dirname, "web", "index.html");

  mainWindow = new BrowserWindow({
    icon: path.join(__dirname, "icon.ico"),
    width: 1360,
    height: 900,
    minWidth: 900,
    minHeight: 650,
    show: false,
    backgroundColor: "#F4F6FB",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      partition: "persist:repet11-desktop"
    }
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("file://")) {
      event.preventDefault();
      if (/^https:\/\//i.test(url)) shell.openExternal(url);
    }
  });
  mainWindow.webContents.once("did-finish-load", () => {
    mainWindow.webContents.send("updates:status", lastUpdateStatus);
    if (app.isPackaged) setTimeout(() => checkForUpdates(), 3500);
  });
  mainWindow.on("closed", () => { mainWindow = null; });
  mainWindow.loadFile(indexPath);
}

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.allowDowngrade = false;
autoUpdater.on("checking-for-update", () => sendUpdateStatus("checking"));
autoUpdater.on("update-available", info => {
  sendUpdateStatus("available", { version: info.version });
});
autoUpdater.on("update-not-available", info => {
  sendUpdateStatus("notAvailable", { version: info && info.version ? info.version : app.getVersion() });
});
autoUpdater.on("download-progress", progress => {
  sendUpdateStatus("downloading", { percent: progress.percent || 0 });
});
autoUpdater.on("update-downloaded", info => {
  updateDownloaded = true;
  sendUpdateStatus("downloaded", { version: info.version });
});
autoUpdater.on("error", error => {
  sendUpdateStatus("error", { message: safeUpdateError(error) });
});

async function checkForUpdates() {
  if (!app.isPackaged) {
    return { state: "error", message: "Проверка обновлений работает в установленной Windows-версии." };
  }
  try {
    const result = await autoUpdater.checkForUpdates();
    return { state: "checking", version: result && result.updateInfo ? result.updateInfo.version : "" };
  } catch (error) {
    const status = { state: "error", message: safeUpdateError(error) };
    sendUpdateStatus(status.state, { message: status.message });
    return status;
  }
}

ipcMain.handle("app:version", () => app.getVersion());
ipcMain.handle("updates:last-status", () => lastUpdateStatus);
ipcMain.handle("updates:check", () => checkForUpdates());
ipcMain.handle("updates:install", () => {
  if (!app.isPackaged || !updateDownloaded) return { ok: false, message: "Обновление ещё не загружено." };
  autoUpdater.quitAndInstall(false, true);
  return { ok: true };
});

app.whenReady().then(createWindow);
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
