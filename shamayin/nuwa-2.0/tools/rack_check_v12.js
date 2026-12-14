// v12 逐卡位置体检：找出「位置不按轨道」「形状过度倾斜」「压领地」的卡
var DW=390, DH=844, LIFT=84, HUB={x:-250,y:95}, R=596, RY=733, VP={x:195,y:-760};
var N=29, STEP=360/N, TOP=20, MAIN=-30;
function uOf(a){ a = ((a%360)+540)%360-180; return Math.max(0, Math.min(1, (TOP-a)/(TOP-MAIN))); }
function card(k, rot){
  var a = TOP - k*STEP + rot, ar = a*Math.PI/180, u = uOf(a), h = DH*(0.25+0.13*u), hw = h/3;
  var px = HUB.x + R*Math.cos(ar), py = HUB.y - RY*Math.sin(ar) - LIFT;
  var lean = Math.max(-0.3, Math.min(0.3, R*Math.sin(ar)/(RY*Math.cos(ar))))*h*0.6;
  var ty = py, by = py+h, bx = px+lean;
  function tx(xb){ return VP.x + (xb-VP.x)*(VP.y-ty)/(VP.y-by); }
  var an = ((a%360)+540)%360-180;
  return {k:k, a:an, u:+u.toFixed(2), h:Math.round(h), lean:Math.round(lean), x:Math.round(px), top:Math.round(ty), bottom:Math.round(by),
          TLx:Math.round(tx(bx-hw)), TRx:Math.round(tx(bx+hw)), BLx:Math.round(bx-hw), BRx:Math.round(bx+hw)};
}
[0, -12.4, -24.8, -37.2].forEach(function(rot){
  var rows = []; for (var k=0;k<N;k++){ var c = card(k, rot); if (c.bottom > 0 && c.top < 844 && c.BRx > -20 && c.TRx > -20 && c.TLx < 420 && c.BLx < 420) rows.push(c); }
  rows.sort(function(p,q){ return q.a - p.a; });
  console.log('--- rot '+rot.toFixed(1));
  rows.forEach(function(c){ var flag = [];
    if (c.bottom > 747) flag.push('压领地(底'+c.bottom+')');
    if (Math.abs(c.lean) > 0.2*c.h) flag.push('倾斜过大('+Math.round(c.lean/c.h*100)+'%)');
    if (c.a > 25 && c.u > 0.5) flag.push('上方却很大');
    console.log('  #'+String(c.k).padStart(2)+' 角'+String(c.a.toFixed(1)).padStart(7)+'  顶心x'+String(c.x).padStart(5)+'  上'+String(c.top).padStart(5)+' 下'+String(c.bottom).padStart(5)+'  高'+c.h+'  宽'+ (c.BRx-c.BLx) +'  '+flag.join(' · ')); });
});

