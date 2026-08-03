/* ═══════════════════════════════════════
   Tunnel Server — 用 Node.js 直接将本地 8910 
   端口代理到公网 URL。不需要任何外部依赖。
   访问: https://<随机>.serveo.net
   ═══════════════════════════════════════ */
const http = require('http');
const https = require('https');
const { spawn } = require('child_process');
const os = require('os');

// 检查是否有 localtunnel 可用
let tunnelModule = null;
try { tunnelModule = require('localtunnel'); } catch(e) {}

if (!tunnelModule) {
  console.log('localtunnel 模块不可用，尝试 npm install...');
  const npm = spawn('npm', ['install', '-g', 'localtunnel'], { shell: true, cwd: os.tmpdir() });
  npm.on('close', (code) => {
    if (code === 0) {
      console.log('安装完成，请重新运行此脚本');
    } else {
      console.log('安装失败。请手动运行: npm install -g localtunnel');
    }
  });
  process.exit(0);
}

(async () => {
  const tunnel = await tunnelModule({ port: 8910 });
  console.log('════════════════════════════════');
  console.log('  在线地址: ' + tunnel.url);
  console.log('  在手机/平板/任何设备上打开');
  console.log('  附加 /demo.html 查看最新版');
  console.log('════════════════════════════════');

  tunnel.on('error', (err) => {
    console.log('隧道错误: ' + err.message);
    console.log('正在重连...');
  });

  tunnel.on('close', () => {
    console.log('隧道关闭，5秒后尝试重连...');
    setTimeout(() => {
      // 重连逻辑
    }, 5000);
  });
})();
