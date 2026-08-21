const fs = require('fs');
const s = fs.readFileSync('shamayin/nuwa-2.0/docs/训练集图册-编号-2026-08-20.html', 'utf8').replace(/\r\n/g, '\n');
const re = /<div class="card"><div class="pic"><span class="num">(\d+)<\/span><img src="([^"]+)"/g;
let m, out = {};
while ((m = re.exec(s))) out[m[1]] = m[2]; // 保留完整 URL（含签名 query）
const keep = ['01','10','11','12','14','16','18','22','33','34','35','36','37','38','39','40','41','42','43','45'];
const res = {};
for (const k of keep) {
  if (out[k]) res[k] = out[k];
  else console.log('MISSING', k);
}
const dolls = {
  52: 'https://sase-public-server-files.oss-cn-hangzhou.aliyuncs.com/saas-1829547276560185%2Fwm_embed_out_WMT_PURE_IMAGE%2F01A01D0E-6A46-5ACD-AB71-075D7C0DC764-839ee723e6e1eb6ab586e1344c3728fb-1787193880349300800-H4fTLPXxxdY.jpg',
  53: 'https://sase-public-server-files.oss-cn-hangzhou.aliyuncs.com/saas-1829547276560185%2Fwm_embed_out_WMT_PURE_IMAGE%2F01A01D0F-2E32-5013-B5BD-23DFF8040CBD-64cc2abd9c97ba5c84fe5e1ab79e89e6-1787193930750268426-XmUkGB7HcbB.jpg',
  54: 'https://sase-public-server-files.oss-cn-hangzhou.aliyuncs.com/saas-1829547276560185%2Fwm_embed_out_WMT_PURE_IMAGE%2F01A01D0F-E8C3-528B-A0E4-2F161E17EB41-16651b1f7b6d4926a7ba4984cb79caa5-1787193978449870746-MRtqdeEthSe.jpg',
  55: 'https://sase-public-server-files.oss-cn-hangzhou.aliyuncs.com/saas-1829547276560185%2Fwm_embed_out_WMT_PURE_IMAGE%2F01A01D10-F99A-5F6F-84AF-3922006E7B46-1017e204adfbb7b5a83871bd323e0127-1787194048036204948-Hsvf3zzE34R.jpg',
  56: 'https://sase-public-server-files.oss-cn-hangzhou.aliyuncs.com/saas-1829547276560185%2Fwm_embed_out_WMT_PURE_IMAGE%2F01A01D11-8EE0-5733-9990-7F5A7BFED313-aae60dead8ef223012d126598b7b23ad-1787194086239014613-WCXz7ywQQK9.jpg',
  57: 'https://sase-public-server-files.oss-cn-hangzhou.aliyuncs.com/saas-1829547276560185%2Fwm_embed_out_WMT_PURE_IMAGE%2F01A01D12-1976-5D3D-9C69-7BD6CAA16BF7-da763c7277565901dfa1f991d0c96e62-1787194121765427032-W2R9bPBsHLR.jpg'
};
for (const k in dolls) res[k] = dolls[k];
fs.writeFileSync('.openclaw/tmp/train_urls_full.json', JSON.stringify(res, null, 1));
let tsv = '';
for (const k in res) tsv += 'rushi-' + k + '.png\t' + res[k] + '\n';
fs.writeFileSync('.openclaw/tmp/dl_list_full.tsv', tsv);
console.log('extracted total:', Object.keys(res).length);
