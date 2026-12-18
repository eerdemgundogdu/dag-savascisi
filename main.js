const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

app.commandLine.appendSwitch('force_high_performance_gpu');
if (!app.requestSingleInstanceLock()) app.quit();

let win;
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 600,
    backgroundColor: '#000000', show: false, title: 'Dağ Savaşçısı',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'game', 'index.html'));

  // Geliştirme denetimi: DS_SHOT=dosya.png ile açılırsa ekran görüntüsü alıp kapanır.
  if (process.env.DS_SHOT) {
    win.webContents.on('console-message', (_e, level, msg) => { if (level >= 2) console.log('KONSOL:', msg); });
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const js = process.env.DS_JS || '';
      if (js) { await win.webContents.executeJavaScript(js).catch(e => console.log('JS:', e.message)); await new Promise(r => setTimeout(r, 2500)); }
      const err = await win.webContents.executeJavaScript("document.getElementById('err').textContent");
      console.log('HATA KUTUSU:', err || '(boş)');
      const img = await win.webContents.capturePage();
      require('fs').writeFileSync(process.env.DS_SHOT, img.toPNG());
      app.quit();
    }, 9000));
  }
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
