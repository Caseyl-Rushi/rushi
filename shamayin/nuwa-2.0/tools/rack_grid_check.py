# -*- coding: utf-8 -*-
# 物候架格子表 v1.1 修正版验算：卡尺寸受高/宽双约束
import math

def dial_top(W, H):
    r = max(18, min(34, min(W, H) * 0.062))
    cy = H - max(r * 2.2, 36)
    return cy - r * 1.8

def calc(W, H, axis_side='left'):
    dialTop = dial_top(W, H)
    tabH = 0.06 * H
    wheelTop = tabH
    wheelH = dialTop - wheelTop
    axisX = W * (0.36 if axis_side == 'left' else 0.64)
    stageW = W - axisX
    fadeW = 0.14 * W
    # 高约束：卡 + 掉出上浮(2%H) + 阴影 12 + 领地间隙 16 要装进轮区
    byH = (wheelH - 0.02 * H - 28) / 1.15
    # 宽约束 A：掉出态整卡进舞台（留 6% 边）
    byStage = stageW * 0.88 * 3 / 2
    # 宽约束 B：主卡左缘避开渐隐带（left 轴）
    byFade = (axisX - fadeW - 8) * 2 * 3 / 2 if axis_side == 'left' else 1e9
    cardH = min(byH, byStage, byFade)
    cardW = cardH * 2 / 3
    inv = []
    if wheelH < cardH * 1.15: inv.append('I4')
    outBottom = (wheelTop + wheelH / 2 - 0.02 * H) + cardH / 2 + 12
    if outBottom > dialTop - 16: inv.append('I2')
    if stageW < cardW * 1.05: inv.append('I6')
    if axis_side == 'left' and (axisX - cardW / 2) < fadeW: inv.append('I7')
    return dict(W=W, H=H, dialTop=round(dialTop), wheelH=round(wheelH), cardW=round(cardW), cardH=round(cardH),
                stageW=round(stageW), stageUse=round(stageW / cardW, 2), inv=inv or ['ALL OK'])

wins = [(390, 844, 'Casey 手机竖'), (360, 640, '窄手机竖'), (1180, 840, 'Casey 电脑宽窗'), (768, 768, '方窗'),
        (320, 568, '极窄 SE'), (1920, 1080, '大桌面'), (844, 390, '手机横')]
for W, H, name in wins:
    print(name, calc(W, H))

