// 物候架摩天轮·几何算数（不起浏览器）
// 相机在轮心下方偏前，俯仰角 pitch(度) 朝上；轮面斜角 BETA；卡=挂在轮缘下的竖直矩形
// TH0=主卡在轮上的角度(180°=最右点·270°=最低点)；其余卡沿弧线向上(角度递减)
function solve(o){
  var D=o.D, R=o.R, a=o.a, BETA=o.BETA*Math.PI/180, STEP=o.STEP, W=o.W, H=o.H;
  var phi=o.pitch*Math.PI/180, cp=Math.cos(phi), sp=Math.sin(phi);
  var CH=o.CH, CW=CH*2/3, HANG=0.05;
  function cam(x,y,z){ y+=a; return {x:x, y:y*cp - z*sp, z:y*sp + z*cp}; }   // 先抬到相机高度，再俯仰
  function prj(p){ return {x:p.x/p.z, y:-p.y/p.z, s:1/p.z}; }
  var u={x:-Math.cos(BETA), y:0, z:Math.sin(BETA)};                          // 轮面里的横向轴(朝屏幕左)
  function rim(deg){ var t=deg*Math.PI/180, c=Math.cos(t), s=Math.sin(t); return {x:R*c*u.x, y:R*s, z:D+R*c*u.z}; }
  var hub=prj(cam(0,0,D));
  var cards=[], zmin=1e9;
  for(var i=0;i<9;i++){
    var P=rim(o.TH0 - i*STEP), top={x:P.x,y:P.y-HANG,z:P.z};
    var C={}; ['TL','TR','BL','BR'].forEach(function(k){
      var sx=(k[1]==='R'?1:-1), sy=(k[0]==='T'?0:-1);                          // 局部 x 轴 = -u(朝屏幕右)
      var c=cam(top.x-sx*CW/2*u.x, top.y+sy*CH, top.z-sx*CW/2*u.z); zmin=Math.min(zmin,c.z); C[k]=prj(c);
    });
    cards.push(C);
  }
  var m=cards[0], mh=m.BL.y-m.TL.y;
  var k=o.mainH*H/mh;                     // 主卡屏幕高 = mainH*H
  var cx=(m.TL.x+m.BR.x)/2, cy=(m.TL.y+m.BR.y)/2;
  var ox=o.cx*W-cx*k, oy=o.cy*H-cy*k;     // 主卡中心落位
  function S(p){ return {x:p.x*k+ox, y:p.y*k+oy}; }
  var hb=S({x:hub.x,y:hub.y});
  var out={phi:o.pitch, zmin:zmin.toFixed(2), hub:'['+Math.round(hb.x)+','+Math.round(hb.y)+']'};
  out.cards=cards.map(function(q){
    var L=S(q.TL),Rr=S(q.TR),B=S(q.BR),Bl=S(q.BL);
    return '['+Math.round((L.x+Rr.x)/2)+','+Math.round(L.y)+' '+Math.round(Rr.x-L.x)+'x'+Math.round(B.y-L.y)+' 收'+((Rr.x-L.x)/(B.x-Bl.x)).toFixed(2)+' 斜'+Math.round(Rr.y-L.y)+']';
  });
  return out;
}
var W=390,H=844, r=Math.min(34,Math.max(18,390*0.062)), dialTop=Math.round(H-Math.max(2.2*r,36)-1.8*r);
function pct(s){ return s.replace(/\[(\-?\d+),(\-?\d+)/g,function(_,x,y){ return '['+Math.round(x/W*100)+'%,'+Math.round(y/H*100)+'%'; }); }
[[4.5,1.1,2.2,38,14,22,220],[4.5,0.9,2.2,38,12,27,220],[4.5,0.9,2.2,38,8,27,220],[4.2,0.8,2.0,40,10,30,220],[4.5,0.9,2.4,42,10,27,225],[4.5,1.0,2.2,38,10,24,220]].forEach(function(p){
  var r=solve({D:p[0],R:p[1],a:p[2],pitch:p[3],BETA:p[4],STEP:p[5],TH0:p[6],W:W,H:H,CH:1.3,mainH:0.34,cx:0.68,cy:0.55});
  console.log('D'+p[0]+' R'+p[1]+' a'+p[2]+' 仰'+p[3]+' 斜'+p[4]+' 步'+p[5]+' 主卡角'+p[6]+'  zmin='+r.zmin+'  轮心='+pct(r.hub)+'  领地线='+dialTop);
  console.log('   '+pct(r.cards.join(' ')));
});


