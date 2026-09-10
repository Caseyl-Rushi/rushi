// 定位: 街道里 goto_scene 的前缀形式
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '街道.gd'), 'utf8');
const withGame = /Game\.goto_scene\("阳台"\)/.test(gd);
const all = [...gd.matchAll(/.{0,12}goto_scene\(.{0,10}/g)].map(m => JSON.stringify(m[0]));
console.log('Game前缀:', withGame);
console.log('全部调用上下文:', all.join(' | '));
