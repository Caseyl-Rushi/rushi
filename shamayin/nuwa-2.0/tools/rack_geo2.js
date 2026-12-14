// 物候架摩天轮·几何算数 v2（不起浏览器）
// 画面=轮子的右下部分：卡从上方进入·沿弧线下落·从右下角滑出·左下留空·轮心在左上
// 相机在轮心下方(a)偏右(e)偏前(D)，抬头 pitch 度；轮面侧角 BETA；TH0=最上面那张的角度，向下每张 +STEP
function solve(o){
  var D=o.D, R=o.R, a=o.a, e=o.e, BETA=o.BETA*Math.PI/180, STEP=o.STEP, W=o.W, H=o.H;
  var phi=o.pitch*Math.PI/180, cp=Math.cos(phi), sp=Math.sin(phi);
  var CH=o.CH, CW=CH*2/3, HANG=0.05;
  var ux=-Math.cos(BETA), uz=Math.sin(BETA);                 // 轮面横向轴(朝屏幕左)
  function cam(x,y,z){ y+=a; return {x:x, y:y*cp - z*sp, z:y*sp + z*cp}; }   // 抬到相机高度 → 绕横轴俯仰(抬头)
  function prj(p){ return {x:p.x/p.z, y:-p.y/p.z, z:p.z}; }
  function rim(deg){ var t=deg*Math.PI/180, c=Math.cos(t), s=Math.sin(t); return {x:-e+R*c*ux, y:R*s, z:D+R*c*uz}; }
  function card(deg){
    var P=rim(deg), tx=P.x, ty=P.y-HANG, tz=P.z, h=CW/2, Q={deg:deg};
    Q.TL=prj(cam(tx+h*ux,ty,tz+h*uz)); Q.TR=prj(cam(tx-h*ux,ty,tz-h*uz));
    Q.BL=prj(cam(tx+h*ux,ty-CH,tz+h*uz)); Q.BR=prj(cam(tx-h*ux,ty-CH,tz-h*uz));
    Q.z=P.z; return Q;
  }
  var cards=[], i; for(i=0;i<10;i++) cards.push(card(o.TH0+i*STEP));
  var m=cards[o.main], k=o.mainH*H/(m.BL.y-m.TL.y);            // 主卡(最下面可见那张)屏幕高
  var hb=prj(cam(-e,0,D)), kx=o.hubX*W-hb.x*k, ky=o.hubY*H-hb.y*k;   // 轮心落位
  function S(p){ return {x:p.x*k+kx, y:p.y*k+ky}; }
  function pc(v,tot){ return Math.round(v/tot*100); }
  var out={hub:'('+pc(hb.x*k+kx,W)+'%,'+pc(hb.y*k+ky,H)+'%)'};
  out.cards=cards.map(function(Q){
    var L=S(Q.TL),Rr=S(Q.TR),B=S(Q.BR),Bl=S(Q.BL);
    return '['+pc((L.x+Rr.x)/2,W)+'%,'+pc(L.y,H)+'%→'+pc(B.y,H)+'% 宽'+pc(Rr.x-L.x,W)+'%]';
  });
  return out;
}
var W=390,H=844;
[[4.5,1.3,2.6,1.6,40,15,15,125,6],[4.5,1.6,2.6,1.6,40,15,15,120,6],[4.5,1.6,3.0,1.6,44,15,14,118,6],[5,1.8,3.0,1.8,44,15,14,120,6],[4.5,1.6,2.6,2.0,40,18,14,118,6],[5,2.0,3.2,2.0,44,18,12,115,7]].forEach(function(p){
  var r=solve({D:p[0],R:p[1],a:p[2],e:p[3],pitch:p[4],BETA:p[5],STEP:p[6],TH0:p[7],main:p[8],W:W,H:H,CH:1.3,mainH:0.30,hubX:0.20,hubY:0.30});
  console.log('D'+p[0]+' R'+p[1]+' a'+p[2]+' e'+p[3]+' 仰'+p[4]+' 斜'+p[5]+' 步'+p[6]+' 起角'+p[7]+'  轮心='+r.hub);
  console.log('   '+r.cards.join(' '));
});
