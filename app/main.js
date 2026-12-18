const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const S = require('./store.js');
const Web = require('./web.js');
const WEB = (() => { try { return require('./web.json'); } catch { return {}; } })();

// Two windows would overwrite each other's datos.json: keep one.
const firstInstance = app.requestSingleInstanceLock();
if (!firstInstance) app.quit();

const DIR = process.env.MEZCLADOR_DIR || path.join(app.getPath('documents'), 'Mezclador');
let win = null, cleaned = false;

const today = () => {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

function handlers() {
  ipcMain.handle('load', () => {
    const r = S.load(DIR);
    // Unused images are only removed at startup, so undo can still bring a deleted troop back.
    if (!cleaned && !r.warning) { S.gcImages(DIR, r.data); cleaned = true; }
    return { ...r, imgBase: pathToFileURL(path.join(DIR, 'imagenes')).href + '/' };
  });
  ipcMain.handle('save', (_e, data) => S.save(DIR, data));
  ipcMain.handle('saveImage', (_e, bytes, ext) => {
    if (!(bytes instanceof Uint8Array) || bytes.length > 20e6) throw new Error('Imagen no válida o mayor a 20 MB.');
    return S.saveImage(DIR, bytes, ext);
  });
  ipcMain.handle('backup', () => S.backup(DIR));
  ipcMain.handle('openFolder', () => shell.openPath(DIR));
  // La red se usa solo acá, en el proceso principal; la pantalla no tiene acceso a internet.
  ipcMain.handle('webTraer', () => (Web.configurada(WEB) ? Web.traer(WEB) : null));
  ipcMain.handle('webImagenes', (_e, lista) => {
    if (!Web.configurada(WEB) || !Array.isArray(lista) || lista.length > 5000) throw new Error('Pedido de imágenes no válido.');
    return Web.bajarImagenes(DIR, lista.map((x) => ({ id: String(x?.id), url: String(x?.url) })), WEB);
  });
  ipcMain.handle('export', async (_e, data) => {
    const r = await dialog.showSaveDialog(win, {
      title: 'Exportar catálogo',
      defaultPath: path.join(app.getPath('documents'), `catalogo-${today()}.mezclador`),
      filters: [{ name: 'Catálogo del Mezclador', extensions: ['mezclador'] }],
    });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, JSON.stringify(S.exportBundle(DIR, data)));
    return r.filePath;
  });
  ipcMain.handle('import', async () => {
    const r = await dialog.showOpenDialog(win, {
      title: 'Importar catálogo',
      properties: ['openFile'],
      filters: [{ name: 'Catálogo del Mezclador', extensions: ['mezclador', 'json'] }],
    });
    if (r.canceled || !r.filePaths[0]) return null;
    let bundle;
    try { bundle = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); } catch { throw new Error('El archivo no es un catálogo del Mezclador.'); }
    return S.readBundle(DIR, bundle);
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600,
    backgroundColor: '#1a0c10', title: 'Mezclador de tropas', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));

  if (process.env.MEZCLADOR_SELFTEST) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const r = await win.webContents.executeJavaScript(
        `({ title: document.title, api: !!window.api, rows: document.querySelectorAll('#list .row').length,
           welcomeShown: !document.getElementById('welcome').hidden, imgWidth: document.querySelector('#list img')?.naturalWidth ?? null,
           font: document.fonts.check('700 16px Cinzel'), banner: document.getElementById('banner').textContent })`);
      fs.writeFileSync(path.join(DIR, 'selftest.json'), JSON.stringify(r));
      app.quit();
    }, 1500));
  }
}

app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});
app.whenReady().then(() => {
  if (!firstInstance) return;
  Menu.setApplicationMenu(null);
  handlers();
  createWindow();
});
app.on('window-all-closed', () => app.quit());
