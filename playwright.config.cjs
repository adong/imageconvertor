const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests', testMatch: '*.spec.cjs', timeout: 60000,
  expect: { timeout: 20000 }, workers: 1, retries: 0,
  reporter: [['list']],
  use: {baseURL: 'http://127.0.0.1:18342', viewport: {width:1280,height:900}},
  webServer: {command:'python3 -m http.server 18342 --bind 127.0.0.1',url:'http://127.0.0.1:18342',reuseExistingServer:false},
  projects: ['chromium','firefox','webkit'].map(browserName=>({name:browserName,use:{browserName}}))
});
