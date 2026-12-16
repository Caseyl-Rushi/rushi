# -*- coding: utf-8 -*-
# 量三张截图的真实像素尺寸（不靠肉眼估比例）
import struct, sys, os
def png_size(p):
    with open(p, 'rb') as f:
        head = f.read(26)
    if head[:8] != b'\x89PNG\r\n\x1a\n': return None
    w, h = struct.unpack('>II', head[16:24]); return w, h
def jpeg_size(p):
    with open(p, 'rb') as f:
        data = f.read()
    if data[:2] != b'\xff\xd8': return None
    i = 2
    while i < len(data) - 9:
        if data[i] != 0xFF: i += 1; continue
        m = data[i + 1]
        if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
            h, w = struct.unpack('>HH', data[i + 5:i + 9]); return w, h
        if m in (0xD8, 0xD9) or 0xD0 <= m <= 0xD7: i += 2; continue
        seg = struct.unpack('>H', data[i + 2:i + 4])[0]; i += 2 + seg
    return None
base = r'C:\Users\casey\Pictures\Screenshots'
for name, kind in [('屏幕截图 2026-12-15 113429.png', 'png'), ('微信图片_20261215113534_30_81.jpg', 'jpg'), ('微信图片_20261215113639_3_614.jpg', 'jpg')]:
    p = os.path.join(base, name)
    sz = png_size(p) if kind == 'png' else jpeg_size(p)
    if sz:
        w, h = sz
        print('%s  %d×%d  宽/高=%.4f  %s' % (name.encode('unicode_escape').decode() if False else {'屏幕截图 2026-12-15 113429.png': '电脑', '微信图片_20261215113534_30_81.jpg': '手机', '微信图片_20261215113639_3_614.jpg': '折叠屏'}[name], w, h, w / h, '大小 %d KB' % (os.path.getsize(p) // 1024)))
    else:
        print(name, '读不出尺寸')
print('对照：转轮画面的设计比例 390/844 = %.4f' % (390 / 844))
