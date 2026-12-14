// 物候架转轮 v9·格子表算数 + 不变量自检（不起浏览器·设计空间 390×844）
var DW=390, DH=844, HUB={x:-250,y:95}, R=596, RY=R*1.23, VP={x:195,y:-760};
var ANG=[20,8,-5,-18,-30,-42], PULL={x0:20,y0:166,x1:200,y1:366}, TITLE={x:62,y:66};
var LIFT=84;
function rimL(a,k){ var p=rim(a,k); p.y-=LIFT; return p; }
var r=Math.max(18,Math.min(34,DW*0.062)), dialTop=DH-Math.max(r*2.2,36)-r*1.8, GAP=16;
function rim(a,k){ a*=Math.PI/180; return {x:HUB.x+R*k*Math.cos(a), y:HUB.y-RY*k*Math.sin(a)}; }
function quad(ang,u){
  var p=rimL(ang,1), a=ang*Math.PI/180, d={x:R*Math.sin(a), y:RY*Math.cos(a)};
  var h=DH*(0.19+0.08*u), hw=h/3, lean=(d.x/d.y)*h*0.6, ty=p.y, by=p.y+h, bx=p.x+lean;
  function tx(xb){ return VP.x+(xb-VP.x)*(VP.y-ty)/(VP.y-by); }
  return {TL:{x:tx(bx-hw),y:ty}, TR:{x:tx(bx+hw),y:ty}, BL:{x:bx-hw,y:by}, BR:{x:bx+hw,y:by}};
}
var bad=[], rows=[];
ANG.forEach(function(a,i){
  var u=i/(ANG.length-1), q=quad(a,u), role=['入场','入场','正文','正文','主卡','滑出'][i];
  rows.push({槽:i, 角度:a, 角色:role, 透明度:[0.5,0.78,1,1,1,0.3][i], 左:q.BL.x, 右:q.BR.x, 上:q.TL.y, 下:q.BL.y, 宽:q.BR.x-q.BL.x, 高:q.BL.y-q.TL.y});
  if (i===ANG.length-1 && q.BL.y > dialTop-GAP) bad.push('槽'+i+'(滑出) 卡底 '+q.BL.y.toFixed(0)+' 压领地');
  var opaque=[0.5,0.78,1,1,1,0.3][i]===1;
  if (opaque){
    if (q.BL.y > dialTop-GAP) bad.push('槽'+i+' 卡底 '+q.BL.y.toFixed(0)+' 超过领地线−间隙 '+(dialTop-GAP).toFixed(0));
    if (q.BL.x < 0) bad.push('槽'+i+' 左边出画 '+q.BL.x.toFixed(0));
    if (q.TL.x < PULL.x1 && q.BL.x < PULL.x1 && q.TL.y < PULL.y1 && q.BL.y > PULL.y0) bad.push('槽'+i+' 压进拉出位');
  }
});
var t=PULL; if (t.y1 > dialTop-GAP) bad.push('拉出位压领地');
if (TITLE.y+30 > PULL.y0) bad.push('标题压拉出位');
console.log(JSON.stringify({设计空间:[DW,DH], 轮:{轮心_设计空间:HUB, 横半径:R, 竖半径:Math.round(RY), 整体上移:LIFT, 轮心在画面上:HUB.y-LIFT}, 领地线:Math.round(dialTop), 卡槽:rows.map(function(x){return {槽:x.槽,角度:x.角度,角色:x.角色,左:Math.round(x.左),右:Math.round(x.右),上:Math.round(x.上),下:Math.round(x.下),宽:Math.round(x.宽),高:Math.round(x.高)};}), 拉出位:PULL, 标题:TITLE, 自检:bad.length?bad:'ALL OK'}, null, 1));



