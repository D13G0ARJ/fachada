(()=>{var Pt="ABCDEF";function ot(e){let o=e*Math.PI/180;return{x:Math.sin(o),z:-Math.cos(o)}}function pe(){let e=ot(66),o=ot(2);return[...Pt].flatMap((a,t)=>Array.from({length:8},(s,l)=>{let f=(t-(Pt.length-1)/2)*1.15,r=(l-7/2)*1.08;return{id:`${a}${String(l+1).padStart(2,"0")}`,index:t*8+l,x:e.x*f+o.x*r,z:e.z*f+o.z*r}}))}var N=pe(),kt=new Map(N.map(e=>[e.id,e])),Oe=N.length*8,[Nt,Dt]=[kt.get("C04"),kt.get("D05")],G={x:(Nt.x+Dt.x)/2,z:(Nt.z+Dt.z)/2};var me=()=>matchMedia("(prefers-reduced-motion: reduce)"),j=()=>me().matches;function Ot(e,o){let a=0,t=0,s=0,l=!0,f=!0,r=!1,u=p=>{a=0;let y=t?p-t:0,v=t?Math.min(y/1e3,.05):1/60;t=p,s+=v,f=!!o(v,s,y),n()},n=()=>{r||a||(f&&l&&!document.hidden?a=requestAnimationFrame(u):t=0)},i=()=>{cancelAnimationFrame(a),a=0,t=0},c=()=>document.hidden?i():n(),d=new IntersectionObserver(([p])=>{l=p.isIntersecting,l?n():i()});return d.observe(e),document.addEventListener("visibilitychange",c),n(),{wake(){f=!0,n()},destroy(){r=!0,i(),d.disconnect(),document.removeEventListener("visibilitychange",c)}}}function Ct(e){let o=0,a=0,t=4,s={quality:1,tired:!1};return Object.assign(s,{frame(l){if(!l||s.tired||t-- >0||(o++,a+=l,o<5||o<40&&a<700))return;let f=a/o;if(o=a=0,!(f<25)){if(s.quality>.5)s.quality=Math.max(.5,s.quality*(f>50?.5:.75));else if(f>45)s.tired=!0;else return;e?.(s)}}})}var F=(e,o,a)=>e+(o-e)*a,rt=(e,o,a)=>Math.min(a,Math.max(o,e)),I=Math.PI/180,nt=(e,o)=>Math.atan2(Math.sin(o-e),Math.cos(o-e)),at=(e,o)=>1-Math.exp(-e*o);function Ut(e,o){let a=new Float32Array(16);for(let t=0;t<4;t++)for(let s=0;s<4;s++){let l=0;for(let f=0;f<4;f++)l+=e[f*4+s]*o[t*4+f];a[t*4+s]=l}return a}var _e=24*I,xt=.05,gt=80,st=Math.tan(_e/2),ve=4.2,Ht=({azimuth:e,pitch:o})=>{let[a,t,s,l]=[Math.sin(e),Math.cos(e),Math.sin(o),Math.cos(o)];return{forward:[a*l,-s,-t*l],right:[t,0,a],up:[a*s,l,-t*s]}};function qt(e){let o={...e,shiftX:0,shiftY:0},a={...o},t={width:1,height:1},s={};function l(){let{forward:n,right:i,up:c}=Ht(o),d=[o.x,o.y,o.z].map((g,T)=>g-n[T]*o.distance),p=t.width/t.height,y=g=>-(g[0]*d[0]+g[1]*d[1]+g[2]*d[2]),v=new Float32Array([i[0],c[0],-n[0],0,i[1],c[1],-n[1],0,i[2],c[2],-n[2],0,y(i),y(c),-y(n),1]),E=xt-gt,b=new Float32Array([1/(st*p),0,0,0,0,1/st,0,0,-o.shiftX,-o.shiftY,(gt+xt)/E,-1,0,0,2*gt*xt/E,0]);Object.assign(s,{eye:d,forward:n,right:i,up:c,aspect:p,tan:st,matrix:Ut(b,v),shift:[o.shiftX,o.shiftY]})}function f(n,i,c,d=s.matrix){let p=d[3]*n+d[7]*i+d[11]*c+d[15],y=(d[0]*n+d[4]*i+d[8]*c+d[12])/p,v=(d[1]*n+d[5]*i+d[9]*c+d[13])/p;return{x:(y+1)/2*t.width,y:(1-v)/2*t.height,depth:p}}function r(n,{azimuth:i,pitch:c},d){let p={width:t.width-d.left-d.right,height:t.height-d.top-d.bottom},{forward:y,right:v,up:E}=Ht({azimuth:i,pitch:c}),b=st*(t.width/t.height)*(p.width/t.width),g=st*(p.height/t.height),[T,C,U]=[0,0,20],q=(L,W)=>L[0]*W[0]+L[1]*W[1]+L[2]*W[2],J=n.map(L=>[q(L,v),q(L,E),q(L,y)]);for(let L=0;L<24;L++){let W=J.map(([h,m,x])=>[(h-T)/(x+U),(m-C)/(x+U)]),it=W.map(h=>h[0]),ct=W.map(h=>h[1]),[B,Q,Z,tt]=[Math.min(...it),Math.max(...it),Math.min(...ct),Math.max(...ct)];T+=(B+Q)/2*U,C+=(Z+tt)/2*U,U*=Math.max((Q-B)/2/b,(tt-Z)/2/g)}return{x:v[0]*T+E[0]*C,y:v[1]*T+E[1]*C,z:v[2]*T+E[2]*C,distance:U,azimuth:i,pitch:c}}let u=n=>({shiftX:(n.left-n.right)/t.width,shiftY:(n.bottom-n.top)/t.height});return l(),{view:s,project:f,fit:r,resize(n,i){t={width:n,height:i},l()},go(n,i,c=!1){a={...a,...n,...u(i)},c&&(Object.assign(o,a),l())},nudge({azimuth:n=0,pitch:i=0,zoom:c=1},d){a.azimuth+=n,a.pitch=Math.min(d.pitch[1],Math.max(d.pitch[0],a.pitch+i)),a.distance=Math.min(d.distance[1],Math.max(d.distance[0],a.distance*c))},get azimuth(){return o.azimuth},step(n){let i=at(ve,n),c=nt(o.azimuth,a.azimuth);if(Math.abs(c)+Math.abs(a.pitch-o.pitch)+Math.abs(a.distance/o.distance-1)+Math.hypot(a.x-o.x,a.y-o.y,a.z-o.z)/o.distance+Math.abs(a.shiftX-o.shiftX)+Math.abs(a.shiftY-o.shiftY)<4e-4)return!1;for(let p of["x","y","z","pitch","shiftX","shiftY"])o[p]=F(o[p],a[p],i);return o.azimuth+=c*i,o.distance*=(a.distance/o.distance)**i,l(),!0}}}function $(e,o,a){let t=(n,i)=>{let c=e.createShader(n);return e.shaderSource(c,i),e.compileShader(c),c},s=e.getExtension("KHR_parallel_shader_compile"),l=e.createProgram(),f=[t(e.VERTEX_SHADER,o),t(e.FRAGMENT_SHADER,a)];f.forEach(n=>e.attachShader(l,n)),e.linkProgram(l);let r=new Map,u=n=>(r.has(n)||r.set(n,e.getUniformLocation(l,n)),r.get(n));return{program:l,done:()=>!s||e.getProgramParameter(l,s.COMPLETION_STATUS_KHR),check(){if(!e.getProgramParameter(l,e.LINK_STATUS))throw new Error(f.map(n=>e.getShaderInfoLog(n)).join(`
`)||e.getProgramInfoLog(l))},use(n){e.useProgram(l);for(let[i,c]of Object.entries(n))typeof c=="number"?e.uniform1f(u(i),c):c.length===2?e.uniform2fv(u(i),c):c.length===3?e.uniform3fv(u(i),c):c.length===16?e.uniformMatrix4fv(u(i),!1,c):e.uniform4fv(u(i),c)}}}function X(e,o,a,{mesh:t=null,firstLocation:s=0}={}){let l=a.reduce((i,c)=>i+c,0),f=new Float32Array(o*l),r=e.createVertexArray();e.bindVertexArray(r),t&&(e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,t,e.STATIC_DRAW),[[3,0],[3,12],[2,24]].forEach(([i,c],d)=>{e.enableVertexAttribArray(d),e.vertexAttribPointer(d,i,e.FLOAT,!1,32,c)}));let u=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,u),e.bufferData(e.ARRAY_BUFFER,f.byteLength,e.DYNAMIC_DRAW);let n=0;return a.forEach((i,c)=>{let d=(t?3:s)+c;e.enableVertexAttribArray(d),e.vertexAttribPointer(d,i,e.FLOAT,!1,l*4,n),e.vertexAttribDivisor(d,1),n+=i*4}),e.bindVertexArray(null),{data:f,stride:l,upload(){e.bindBuffer(e.ARRAY_BUFFER,u),e.bufferSubData(e.ARRAY_BUFFER,0,f)},draw(i,c,d=o){e.bindVertexArray(r),e.drawArraysInstanced(i,0,c,d)}}}function wt(e){let[o,a]=e.split(":").map(Number);return Math.round(((o-18+24)%24+a/60)*6)}var Ge=wt("02:40");var Bt=[{at:"18:00",azimuth:270,height:11,light:[2.6,1.5,.8],sky:[.3,.23,.2],deep:[.03,.046,.054]},{at:"19:10",azimuth:274,height:3,light:[1.2,.42,.2],sky:[.14,.088,.085],deep:[.02,.03,.038]},{at:"19:50",azimuth:240,height:24,light:[.12,.12,.14],sky:[.05,.056,.068],deep:[.014,.022,.028]},{at:"21:30",azimuth:238,height:36,light:[.9,.96,1],sky:[.05,.064,.074],deep:[.013,.022,.027]},{at:"02:40",azimuth:272,height:24,light:[.98,1.06,1.08],sky:[.06,.077,.087],deep:[.0075,.0185,.025]},{at:"04:30",azimuth:288,height:7,light:[.85,.6,.38],sky:[.05,.058,.066],deep:[.012,.02,.025]},{at:"05:20",azimuth:290,height:8,light:[.1,.1,.11],sky:[.042,.054,.066],deep:[.012,.02,.026]},{at:"06:40",azimuth:92,height:10,light:[.7,.4,.32],sky:[.105,.1,.125],deep:[.014,.032,.042]},{at:"07:50",azimuth:98,height:12,light:[2.3,1.4,.86],sky:[.27,.235,.235],deep:[.018,.044,.055]},{at:"11:00",azimuth:145,height:38,light:[1.5,1.4,1.25],sky:[.21,.245,.27],deep:[.02,.054,.066]},{at:"16:00",azimuth:245,height:28,light:[1.7,1.45,1.15],sky:[.28,.28,.28],deep:[.03,.054,.062]}],xe={...Bt[0],step:144},yt=[...Bt.map(e=>({...e,step:wt(e.at)})),xe],Et=(e,o,a)=>e.map((t,s)=>F(t,o[s],a));function Vt(e){let o=Math.max(1,yt.findIndex(r=>r.step>=e)),[a,t]=[yt[o-1],yt[o]],s=(e-a.step)/(t.step-a.step),l=F(a.azimuth,t.azimuth,s)*I,f=F(a.height,t.height,s)*I;return{direction:[Math.sin(l)*Math.cos(f),Math.sin(f),-Math.cos(l)*Math.cos(f)],light:Et(a.light,t.light,s),sky:Et(a.sky,t.sky,s),deep:Et(a.deep,t.deep,s)}}var Rt={fixed:0,yaw:1,blade:2,hub:5},w={paint:0,yellow:1,dark:2,red:3,lamp:4,steel:5,orange:6},O=108,Gt=82,jt=7.5,ut=8,bt=(e,o)=>[e[1]*o[2]-e[2]*o[1],e[2]*o[0]-e[0]*o[2],e[0]*o[1]-e[1]*o[0]],Mt=(e,o)=>e.map((a,t)=>a-o[t]),At=e=>{let o=Math.hypot(...e)||1;return e.map(a=>a/o)};function Tt(){let e=[],o=(t,s,l,f)=>e.push(...t,...s,l,f),a=(t,s,l,f)=>t.forEach((r,u)=>o(r,s[u],l,f));return{data:e,loft(t,s,l){let f=t[0].length,r=t.map((u,n)=>u.map((i,c)=>{let d=Mt(u[(c+1)%f],u[(c+f-1)%f]),p=Mt(t[Math.min(n+1,t.length-1)][c],t[Math.max(n-1,0)][c]);return At(bt(p,d))}));for(let u=0;u<t.length-1;u++)for(let n=0;n<f;n++){let i=(n+1)%f,[c,d,p,y]=[t[u][n],t[u][i],t[u+1][i],t[u+1][n]],[v,E,b,g]=[r[u][n],r[u][i],r[u+1][i],r[u+1][n]];a([c,d,p],[v,E,b],s,l),a([c,p,y],[v,b,g],s,l)}},lathe(t,s,l,{sides:f=14,x:r=0,z:u=0}={}){let n=t.map(([i,c])=>Array.from({length:f},(d,p)=>{let y=p/f*Math.PI*2;return[r+Math.cos(y)*c,i,u+Math.sin(y)*c]}));this.loft(n,s,l)},box([t,s,l],[f,r,u],n,i){let c=(p,y,v)=>[t+p*f/2,s+y*r/2,l+v*u/2],d=[[[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],[[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],[[0,1,0],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],[[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]];for(let[p,y]of d){let[v,E,b,g]=y.map(T=>c(...T));a([v,E,b],[p,p,p],n,i),a([v,b,g],[p,p,p],n,i)}},strut(t,s,l,f,r,u=5){let n=At(Mt(s,t)),i=At(bt(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),c=bt(n,i),d=p=>Array.from({length:u},(y,v)=>{let E=v/u*Math.PI*2;return p.map((b,g)=>b+(i[g]*Math.cos(E)+c[g]*Math.sin(E))*l)});this.loft([d(s),d(t)],f,r)},build:()=>new Float32Array(e)}}function ge(e,o){let s=Array.from({length:18},(f,r)=>{let u=r/17,n=Math.max(0,1-u/.16),i=n>0?3.6+(1-n)*3.4:7*(1-(u-.16)/.84)**.8+.9,c=i*(n>0?.35+n*.65:.35-.2*u),d=(1-u)**2*.3,p=1.6+u*(Gt-1.6),y=u*u*4;return Array.from({length:10},(v,E)=>{let b=E/10*Math.PI*2,g=Math.cos(b)*i*.5-(1-n)*i*.16,T=Math.sin(b)*c*.5*(1-(1-n)*.35*Math.cos(b));return[g*Math.cos(d)-T*Math.sin(d),p,g*Math.sin(d)+T*Math.cos(d)+y]})}),l=14;e.loft(s.slice(0,l+1).reverse(),o,w.paint),e.loft(s.slice(l).reverse(),o,w.red)}function Wt(){let e=Tt(),{fixed:o,yaw:a,blade:t,hub:s}=Rt;e.lathe([[24,3.7],[0,3.7]],o,w.yellow,{sides:16}),e.lathe([[25,7.2],[24,7.2]],o,w.yellow,{sides:16}),e.lathe([[25.02,.1],[25,7.2]],o,w.dark,{sides:16});for(let r=0;r<12;r++){let u=r/12*Math.PI*2,[n,i]=[Math.cos(u)*7,Math.sin(u)*7],[c,d]=[Math.cos(u+Math.PI/6)*7,Math.sin(u+Math.PI/6)*7];e.strut([n,25,i],[n,27.6,i],.18,o,w.yellow,4),e.strut([n,27.6,i],[c,27.6,d],.18,o,w.yellow,4)}for(let r of[-1,1])e.strut([4.6,0,r*1.1],[4.6,25,r*1.1],.32,o,w.yellow);e.lathe([[O-3,2.1],[70,2.65],[25,3.3]],o,w.paint,{sides:18});let l=(r,u,n,i=0)=>[[-u,-n*.7],[-u*.8,-n],[u*.8,-n],[u,-n*.7],[u,n*.7],[u*.8,n],[-u*.8,n],[-u,n*.7]].map(([c,d])=>[c,O+d+i,r]);e.loft([l(5.2,2.6,2.6),l(3.5,3.5,3.6,.2),l(-9,3.5,3.7,.3),l(-12.5,2.9,3,.5),l(-12.6,.1,.1,.5)],a,w.paint),e.box([0,O+4.3,-9.2],[7.6,.4,7],a,w.red);for(let r of[-3.7,3.7])e.strut([r,O+5.8,-12.6],[r,O+5.8,-5.8],.16,a,w.steel,4);e.box([0,O+4.6,-2],[3,1.4,2.4],a,w.dark);let f=[[-2.6,2.4],[-.5,2.9],[1.4,2.5],[2.9,1.4],[3.5,.1]].map(([r,u])=>Array.from({length:14},(n,i)=>{let c=i/14*Math.PI*2;return[Math.cos(c)*u,Math.sin(c)*u,r]}));e.loft(f.reverse(),s,w.paint);for(let r=0;r<3;r++)ge(e,t+r);return e.build()}function $t(){let e=Tt(),{fixed:o}=Rt,a=14;for(let[t,s]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let l=[t*a,24,s*a],f=[t*(a+3),0,s*(a+3)];e.strut(f,l,1.2,o,w.yellow,8),e.strut([t*(a+3),0,s*(a+3)],[-s*a,24,t*a],.6,o,w.yellow)}e.box([0,25,0],[44,2,38],o,w.steel),e.box([0,32,0],[40,12,32],o,w.paint),e.box([0,39,0],[44,1.4,36],o,w.steel),e.box([-6,45,2],[26,11,28],o,w.paint),e.box([12,43,-6],[9,7,12],o,w.dark);for(let t=0;t<7;t++)e.box([-18+t*6,33,16.2],[2.6,1.8,.4],o,w.lamp),e.box([20.2,33,-12+t*4],[.4,1.8,1.8],o,w.lamp);for(let t=0;t<4;t++)e.box([7.2,46,-8+t*6],[.4,1.8,2.6],o,w.lamp);return e.lathe([[54,11],[52.6,11]],o,w.dark,{sides:8,x:-8,z:0}),e.lathe([[54.02,.1],[54,11]],o,w.steel,{sides:8,x:-8,z:0}),e.strut([17,40,13],[17,60,13],.9,o,w.orange),e.strut([17,59,13],[-6,68,24],.6,o,w.orange),e.build()}function Xt(){let e=Tt(),{yaw:o}=Rt;for(let a of[-1,1]){let t=(s,l,f)=>[[-l,4],[l,4],[l*.7,f],[-l*.7,f]].map(([r,u])=>[r+a*3.2,u,s]);e.loft([t(13,.2,3),t(9,1.3,.6),t(-12,1.6,.2),t(-12.1,.1,2)],o,w.orange)}return e.box([0,4.2,-.5],[9.6,1,23],o,w.steel),e.box([0,7,-2],[7.4,4.8,9],o,w.paint),e.box([0,10.6,-1],[6,2.6,5],o,w.paint),e.box([0,10.9,1.6],[5.4,1.3,.3],o,w.lamp),e.box([0,7.6,2.6],[6,1.2,.3],o,w.lamp),e.strut([0,12,-2],[0,17,-3],.25,o,w.steel,4),e.build()}var we=[1,.13,.07],ye=[1,.62,.16],zt=[1,.74,.42],Ee=[.2,1,.5],be=3,Me=5,Yt=new Set(["A01","A08","F01","F08"]),Ae=2,Jt=e=>(N.length+Yt.size+2+e*Ae)*2,Kt=(e,o,a)=>{let t=e%o/o;return Math.min(1,Math.max(0,Math.min(t*14,(a-t)*9)))};function Qt(e,{time:o,night:a,scale:t,pixels:s,vessels:l,still:f,dims:r}){let{data:u,stride:n}=e,i=f?.8:.16+.84*Kt(o,be,.45),c=f?.8:Kt(o,Me,.22),d=0,p=(v,E,b,g,T,C)=>{let U=C*(.25+.75*a);for(let q of[0,1])u.set([v,q?-E*.55:E,b,g,...T.map(J=>J*U),q],d*n),d++},y=t*.001;N.forEach((v,E)=>{let b=1-r[E]*.75;p(v.x,(O+7)*y,v.z,11*s,we,i*b),Yt.has(v.id)&&p(v.x,27*y,v.z,13*s,ye,c)}),p(G.x,34*y,G.z,34*s,zt,.5),p(G.x-.02,56*y,G.z,9*s,Ee,.7);for(let v of l){let E=v.shown?1:0;p(v.x,34*y,v.z,17*s,zt,E*.95),p(v.x,16*y,v.z,24*s,zt,E*.4)}}var Zt=.045,te=.25;var k=`#version 300 es
precision highp float;
precision highp int;
`,Y=`
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
`,dt=`
uniform vec3 u_sky;
vec3 haze(vec3 color, float distance_, float density) { return mix(u_sky * .62, color, exp(-distance_ * density)); }
vec3 finish(vec3 c) {
    c = c * (1. + c * .16) / (1. + c * .92);
    return pow(max(c, 0.), vec3(1. / 2.2));
}
`,ht=`
uniform sampler2D u_field;
uniform vec2 u_wind;
uniform float u_time;
const float FIELD_KM = 20.;
vec2 fieldAt(vec2 p) {
    vec2 side = vec2(-u_wind.y, u_wind.x);
    vec2 q = vec2(dot(p, u_wind), dot(p, side));
    float sway = noise(vec2(q.x * 1.5 - u_time * .055, q.y * .8)) - .5 + (noise(vec2(q.x * 4.6 - u_time * .13, q.y * 2.6 + 9.)) - .5) * .4;
    return texture(u_field, (p + side * sway * .17) / FIELD_KM + .5).rg;
}
`;var It=`${k}
out vec2 v_uv;
void main() { v_uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v_uv * 2. - 1., 0., 1.); }`,ee=e=>`${k}
in vec2 v_uv;
out vec4 outColor;
uniform vec4 u_rotors[${e}]; // x, z, empuje, di\xE1metro dibujado en km
uniform vec2 u_wind;
void main() {
    vec2 p = (v_uv - .5) * 20.;
    float squares = 0., churn = 0.;
    for (int i = 0; i < ${e}; i++) {
        vec4 rotor = u_rotors[i];
        vec2 d = (p - rotor.xy) / rotor.w;
        float behind = dot(d, u_wind);
        if (behind < -.2) continue;
        float aside = dot(d, vec2(-u_wind.y, u_wind.x));
        float width = ${Zt.toFixed(4)} * max(behind, 0.) * 1.15 + ${te.toFixed(3)};
        float wide = max(width, .4);
        float root = 1. - rotor.z / (8. * wide * wide);
        float lost = (1. - sqrt(max(root, 0.))) * exp(-aside * aside / (2. * width * width)) * smoothstep(-.2, .5, behind);
        squares += lost * lost;
        float edge = abs(aside) - width * 1.3;
        churn += rotor.z * exp(-edge * edge * 30.) * exp(-behind * .22) * smoothstep(-.1, .3, behind);
    }
    outColor = vec4(sqrt(squares), min(churn, 1.), 0., 1.);
}`;var oe=`${k}
layout(location = 0) in vec4 i_place; // x, z, potencia (0 a 1), estado
layout(location = 1) in vec4 i_state; // posible (0 a 1), atenuada, se\xF1alada, radio en km
uniform mat4 u_matrix;
out vec2 v_at;
flat out vec4 v_place;
flat out vec4 v_state;
void main() {
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    v_at = corner * 1.35;
    v_place = i_place;
    v_state = i_state;
    vec2 p = i_place.xy + v_at * i_state.w;
    gl_Position = u_matrix * vec4(p.x, .002, p.y, 1.);
}`,re=`${k}
in vec2 v_at;
flat in vec4 v_place;
flat in vec4 v_state;
out vec4 outColor;
uniform vec3 u_ink, u_alert, u_warn;
uniform float u_level;
const float TURN = 6.2831853;
float band(float r, float at, float half_, float soft) { return smoothstep(half_ + soft, half_ - soft * .3, abs(r - at)); }
void main() {
    float r = length(v_at);
    float soft = fwidth(r) * .8;
    float angle = fract(atan(v_at.x, -v_at.y) / TURN);
    float power = v_place.z, state = v_place.w, possible = v_state.x;
    vec3 ink = state > .5 ? (state < 1.5 ? u_alert : u_warn) : u_ink;
    float track = band(r, 1., .012, soft) * (state > .5 ? .55 : .2);
    if (state > 1.5 && state < 2.5) track *= step(.5, fract(angle * 18.));
    float arc = band(r, 1., .024, soft) * step(angle, power) * step(.004, power) * .74;
    float lost = band(r, 1., .024, soft) * step(power, angle) * step(angle, possible) * .34;
    float picked = band(r, 1.2, .016, soft) * v_state.z;
    // Sombra de contacto y espuma en la base
    float shade = smoothstep(.42, .0, r) * .5;
    float froth = smoothstep(.1, .05, r) * .25;
    float alpha = max(max(track, arc), max(lost, picked)) * (1. - v_state.y * .8);
    vec3 color = mix(ink, u_ink, picked) * alpha * u_level + vec3(.5) * froth * .5 * u_level;
    outColor = vec4(color, clamp(alpha + shade * (1. - alpha), 0., 1.));
}`,St=14,ne=`${k}
layout(location = 0) in vec4 i_seed;
uniform mat4 u_matrix;
uniform vec2 u_res;
uniform float u_speed, u_width;
out float v_alpha;
out float v_edge;
${Y}${ht}
const float SPAN = 15.;
vec3 pointAt(float along, float across) {
    vec2 side = vec2(-u_wind.y, u_wind.x);
    across += (noise(vec2(along * .7 - u_time * .02, across * 2. + i_seed.z * 7.)) - .5) * .3;
    vec2 p = u_wind * along + side * across;
    return vec3(p.x, .03 + .05 * i_seed.z, p.y);
}
void main() {
    float joint = float(gl_VertexID >> 1), end = float(gl_VertexID & 1) * 2. - 1.;
    float s = joint / ${(St-1).toFixed(1)};
    float life = fract(i_seed.x + u_time * u_speed * .0021 * (.8 + .4 * i_seed.w));
    float head = (life - .5) * SPAN, across = (i_seed.y - .5) * SPAN;
    float reach = u_speed * .11 * (.6 + .8 * i_seed.w);
    vec3 a = pointAt(head - s * reach, across), b = pointAt(head - s * reach - .05, across);
    vec4 ca = u_matrix * vec4(a, 1.), cb = u_matrix * vec4(b, 1.);
    vec2 dir = normalize((ca.xy / ca.w - cb.xy / cb.w) * u_res + 1e-5);
    ca.xy += vec2(-dir.y, dir.x) * end * u_width / u_res * ca.w;
    float lost = fieldAt(a.xz).r;
    v_alpha = pow(1. - s, 1.6) * smoothstep(0., .08, s + .02) * smoothstep(0., .06, life) * smoothstep(1., .94, life) * clamp(1. - lost * 3.4, 0., 1.) * (.25 + .75 * i_seed.w);
    v_edge = end;
    gl_Position = ca;
}`,ae=`${k}
in float v_alpha;
in float v_edge;
out vec4 outColor;
uniform vec3 u_ink;
uniform float u_level;
void main() {
    float alpha = v_alpha * (1. - v_edge * v_edge) * .2 * u_level;
    outColor = vec4(u_ink * alpha, alpha);
}`,se=`${k}
layout(location = 0) in vec4 i_place; // x, y, z, tama\xF1o en px
layout(location = 1) in vec4 i_color; // color, reflejo (1) o luz (0)
uniform mat4 u_matrix;
uniform vec2 u_res;
out vec2 v_at;
flat out vec4 v_color;
void main() {
    v_at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    v_color = i_color;
    vec4 center = u_matrix * vec4(i_place.xyz, 1.);
    vec2 size = i_color.w > .5 ? vec2(.55, 3.4) : vec2(1.);
    center.xy += v_at * size * i_place.w / u_res * center.w;
    gl_Position = center;
}`,ie=`${k}
in vec2 v_at;
flat in vec4 v_color;
out vec4 outColor;
void main() {
    float r = length(v_at);
    float halo = pow(max(1. - r, 0.), 3.) * .55, core = v_color.w > .5 ? 0. : smoothstep(.2, .08, r);
    float level = v_color.w > .5 ? halo * .5 : halo + core;
    outColor = vec4(v_color.rgb * level + vec3(core * .25) * length(v_color.rgb), 0.);
}`;var ce=`${k}
in vec2 v_uv;
out vec4 outColor;
uniform vec3 u_eye, u_forward, u_right, u_up, u_lightDir, u_light, u_deep;
uniform vec2 u_shift, u_res;
uniform float u_aspect, u_tan, u_speed, u_waves;
${Y}${dt}${ht}
// Oleaje como suma de ondas, de 700 m a 10 m, abiertas en abanico alrededor del viento. Lo que no cabe en un
// p\xEDxel no se dibuja: pasa a rough, la dispersi\xF3n que ensancha el reflejo. As\xED no parpadea de lejos.
const int WAVES = 30;
vec2 waveSlope(vec2 q, float force, float footprint, out float rough) {
    vec2 slope = vec2(0.);
    rough = 0.;
    float size = .7;
    for (int i = 0; i < WAVES; i++) {
        float n = float(i);
        float fan = fract(n * .618034 + .13) * 2. - 1.;
        float angle = fan * abs(fan) * 1.1 + sin(n * 4.1) * .2;
        float steep = i < 6 ? .017 * u_waves : mix(.034, .052, n / 30.) * force * (i > 17 ? force : 1.);
        float seen = exp(-pow(footprint / size * 2.6, 2.));
        vec2 k = vec2(cos(angle), sin(angle)) * 6.2831853 / size;
        float pace = sqrt(size) * .16; // las largas corren m\xE1s que las cortas
        float patch_ = noise(q / size * .31 + n * 7.3);
        float group = .25 + 1.3 * patch_;
        slope += k * size / 6.2831853 * steep * group * seen * cos(dot(k, q) - u_time * pace / size * 6.2831853 * .4 + n * 2.4 + patch_ * 7.);
        rough += steep * steep * .5 * (1. - seen * seen);
        size *= .865;
    }
    return slope;
}
vec3 skyColor(vec3 dir) {
    float low = 1. - clamp(dir.y, 0., 1.);
    float toward = max(dot(normalize(dir.xz + 1e-4), normalize(u_lightDir.xz)), 0.);
    return u_sky * (.45 + .75 * low * low * low) + u_light * .035 * pow(toward, 3.) * low * low;
}
void main() {
    vec2 ndc = v_uv * 2. - 1. - u_shift;
    vec3 ray = normalize(u_forward + u_right * ndc.x * u_tan * u_aspect + u_up * ndc.y * u_tan);
    float distance_ = u_eye.y / max(-ray.y, .012);
    vec2 p = u_eye.xz + ray.xz * distance_;
    float footprint = distance_ * u_tan * 2. / u_res.y / sqrt(max(-ray.y, .02));

    vec2 side = vec2(-u_wind.y, u_wind.x);
    vec2 q = vec2(dot(p, u_wind), dot(p, side));
    vec2 field = fieldAt(p);
    float gusts = noise(vec2(q.x * .42 - u_time * .05, q.y * .7)) * .6 + noise(vec2(q.x * 1.3 - u_time * .09, q.y * 2.1)) * .4;
    float speed = u_speed * (1. - field.r) * (.9 + .2 * gusts);
    float force = clamp(speed / 14., 0., 1.2);

    float rough;
    vec2 local = waveSlope(q, force, footprint, rough);
    vec2 slope = u_wind * local.x + side * local.y;
    vec3 normal = normalize(vec3(-slope.x, 1., -slope.y));

    vec3 view = -ray;
    float facing = max(dot(normal, view), .02);
    float fresnel = .02 + .98 * pow(1. - facing, 5.);
    vec3 bounce = reflect(ray, normal);
    bounce.y = abs(bounce.y);
    vec3 color = u_deep * (.5 + .5 * force) + skyColor(bounce) * fresnel * (.7 + .5 * force);

    // Reflejo del astro: qu\xE9 parte de las caritas del agua apunta justo a \xE9l
    vec3 middle = normalize(view + u_lightDir);
    vec2 needed = -middle.xz / middle.y - slope;
    float spread = .0022 + .0011 * speed + rough * .6;
    float along = dot(needed, u_wind), aside = dot(needed, side);
    float group = .72 + .5 * noise(q * vec2(2.2, 3.) - vec2(u_time * .06, 0.));
    float facets = exp(-(along * along / (1.15 * spread) + aside * aside / (.85 * spread)) * .5) / spread;
    color += u_light * facets * group * .0053 * (.25 + .75 * force);

    // Hileras de espuma: con viento se ordenan en su misma direcci\xF3n
    float rows = noise(vec2(q.x * .9 - u_time * .05, q.y * 9.)) * noise(vec2(q.x * 1.7 - u_time * .12, q.y * 27. + noise(q * 1.3) * 3.));
    float foam = smoothstep(.34, .72, rows) * smoothstep(.42, .95, force);
    color += (u_sky * .55 + u_light * .05) * foam * .3;

    // El borde de la estela revuelve el agua
    color += (u_sky * .5 + u_light * .03) * field.g * .11 * (.5 + noise(vec2(q.x * 9. - u_time * .3, q.y * 22.)));
    color *= 1. - .74 * smoothstep(.02, .4, field.r);

    color = haze(color, distance_, .012);
    vec2 corner = (v_uv - .5) * vec2(1.05, .9);
    color *= 1. - dot(corner, corner) * .62;
    outColor = vec4(finish(color) + (hash(gl_FragCoord.xy + fract(u_time)) - .5) / 160., 1.);
}`;var le=`${k}
layout(location = 0) in vec3 a_position;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec2 a_kind; // pieza, material
layout(location = 3) in vec4 i_place; // x, z, orientaci\xF3n, giro del rotor
layout(location = 4) in vec4 i_state; // paso de pala, atenuada, se\xF1alada, escala
uniform mat4 u_matrix;
uniform vec3 u_eye;
uniform float u_mirror, u_time;
out vec3 v_normal;
out vec3 v_world;
flat out vec2 v_flags;
flat out float v_material;
mat2 spin(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
void main() {
    vec3 p = a_position, n = a_normal;
    if (a_kind.x > 1.5) {
        if (a_kind.x < 4.5) {
            mat2 pitch = spin(i_state.x);
            p.xz = pitch * p.xz;
            n.xz = pitch * n.xz;
        }
        mat2 turn = spin(i_place.w + (a_kind.x < 4.5 ? (a_kind.x - 2.) * 2.0943951 : 0.));
        p.xy = turn * p.xy;
        n.xy = turn * n.xy;
        p += vec3(0., ${O.toFixed(1)}, ${jt.toFixed(1)});
    }
    if (a_kind.x > .5) {
        mat2 yaw = spin(i_place.z);
        p.xz = yaw * p.xz;
        n.xz = yaw * n.xz;
    }
    vec3 world = vec3(i_place.x, 0., i_place.y) + p * i_state.w * .001;
    if (u_mirror < 0.) {
        world.y = -world.y;
        n.y = -n.y;
        world.x += sin(world.y * 95. + u_time * 1.6 + i_place.x * 9.) * .012 * smoothstep(0., -.12, world.y);
    }
    v_normal = n;
    v_world = world;
    v_flags = i_state.yz;
    v_material = a_kind.y;
    gl_Position = u_matrix * vec4(world, 1.);
}`,ue=`${k}
in vec3 v_normal;
in vec3 v_world;
flat in vec2 v_flags;
flat in float v_material;
out vec4 outColor;
uniform vec3 u_eye, u_lightDir, u_light, u_deep;
uniform float u_mirror, u_night, u_time;
${Y}${dt}
const vec3 PAINT[7] = vec3[7](vec3(.72, .74, .74), vec3(.80, .50, .05), vec3(.07, .08, .09), vec3(.58, .07, .05), vec3(1., .72, .36), vec3(.30, .33, .35), vec3(.72, .22, .05));
void main() {
    vec3 normal = normalize(v_normal);
    vec3 view = u_eye - v_world;
    float distance_ = length(view);
    view /= distance_;
    if (dot(normal, view) < 0.) normal = -normal;
    int material = int(v_material + .5);
    vec3 base = PAINT[material];
    float sun = max(dot(normal, u_lightDir), 0.);
    float wrap = max(dot(normal, u_lightDir) * .5 + .5, 0.);
    float rim = pow(1. - max(dot(normal, view), 0.), 2.6) * (.35 + .65 * max(dot(-view, u_lightDir), 0.));
    vec3 half_ = normalize(view + u_lightDir);
    float shine = pow(max(dot(normal, half_), 0.), 38.) * .6;
    vec3 ambient = u_sky * (1.5 + 3.4 * u_night + (.7 + 1.2 * u_night) * normal.y) + u_deep * .9;
    // Luz de trabajo de la plataforma: de noche, la base amarilla se distingue
    float work = u_night * exp(-abs(v_world.y) * 14.) * .22;
    vec3 color = base * (u_light * (sun * .75 + wrap * .12) + ambient + vec3(1., .78, .5) * work) + u_light * (rim * .55 + shine);
    if (material == 4) color = mix(vec3(.05, .06, .07), vec3(1.7, 1.12, .55), u_night);
    color = haze(color, distance_, .012);
    color = mix(color, u_deep * 1.8 + u_sky * .12, v_flags.x * .78);
    color *= 1. + v_flags.y * .35;
    float alpha = 1.;
    if (u_mirror < 0.) alpha = .30 * smoothstep(-.36, 0., v_world.y) * (.6 + .4 * noise(vec2(v_world.x * 30., v_world.y * 90. + u_time)));
    outColor = vec4(finish(color) * alpha, alpha);
}`;var _t=3.6,Re=5,Te=.36,ft=768,ze=.36,Ft=3,Ie=2,Se=1/31,Fe={stopped:1,silent:2,limited:3,drift:3},Le=1.45,pt={sea:{azimuth:270*I,pitch:28*I},top:{azimuth:360*I,pitch:89.4*I}},Pe={azimuth:250*I,pitch:31*I},de={pitch:12*I,distance:2.9},he={pitch:[7*I,89.4*I],distance:[1.2,42]},mt=O*_t/1e3,fe=[.93,.92,.86],ke=[.96,.36,.27],Ne=[.93,.7,.32];function De(e,{onMove:o,onReady:a}){let t=e.getContext("webgl2",{antialias:!0,alpha:!0,premultipliedAlpha:!0,powerPreference:"high-performance",failIfMajorPerformanceCaveat:!0});if(!t)return null;let s=qt({x:0,y:0,z:0,distance:22,...pt.sea}),l=Ct(()=>q()),f=matchMedia("(max-width: 760px)").matches?520:1250,r=null,u={top:0,right:0,bottom:0,left:0},n="sea",i=null,c=!1,d=1,p=0,y=!1,v=!1,E=!0,b=null,g={speed:0,direction:0,waves:0,step:0},T=N.map(h=>({x:h.x,z:h.z,yaw:0,spin:h.index*1.7,rate:0,pitch:0,power:0,possible:0,thrust:0,state:0,dim:0,mark:0}));function C(){let h=Wt(),m=$t(),x=Xt(),M=[4,4];r={field:$(t,It,ee(N.length)),sea:$(t,It,ce),solid:$(t,le,ue),ring:$(t,oe,re),thread:$(t,ne,ae),glow:$(t,se,ie),turbines:X(t,N.length,M,{mesh:h}),substation:X(t,1,M,{mesh:m}),vessels:X(t,Ft,M,{mesh:x}),rings:X(t,N.length,M),seeds:X(t,f,[4]),lights:X(t,Jt(Ft),M),vertices:{turbine:h.length/ut,substation:m.length/ut,vessel:x.length/ut},empty:t.createVertexArray(),texture:t.createTexture(),target:t.createFramebuffer()};let z=t.getExtension("EXT_color_buffer_float")||t.getExtension("EXT_color_buffer_half_float");t.bindTexture(t.TEXTURE_2D,r.texture),t.texStorage2D(t.TEXTURE_2D,1,z?t.RGBA16F:t.RGBA8,ft,ft);for(let[_,S]of[[t.TEXTURE_MIN_FILTER,t.LINEAR],[t.TEXTURE_MAG_FILTER,t.LINEAR],[t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE],[t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE]])t.texParameteri(t.TEXTURE_2D,_,S);t.bindFramebuffer(t.FRAMEBUFFER,r.target),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,r.texture,0),t.bindFramebuffer(t.FRAMEBUFFER,null),r.substation.data.set([G.x,G.z,0,0,0,0,0,_t*1.35]),r.substation.upload();let P=.61803398875;for(let _=0;_<f;_++)r.seeds.data.set([_*P%1,(_+.5)/f,_*.7548776662%1,_*.5698402909%1],_*4);r.seeds.upload()}function U(){if(y)return!0;let h=[r.field,r.sea,r.solid,r.ring,r.thread,r.glow];return t.isContextLost()||!h.every(m=>m.done())?!1:(h.forEach(m=>m.check()),y=!0,!0)}function q(){let h=e.getBoundingClientRect();!h.width||!h.height||(d=Math.min(devicePixelRatio||1,Ie)*l.quality,e.width=Math.round(h.width*d),e.height=Math.round(h.height*d),s.resize(h.width,h.height),L(!0))}function J(h){let m=T[h],x=[...T.filter((z,P)=>P!==h),{...G,wide:3}],M={cost:1/0,azimuth:pt.sea.azimuth};for(let z=-72;z<=72;z+=4){let P=pt.sea.azimuth+z*I,[_,S]=[Math.sin(P),-Math.cos(P)],A=x.reduce((D,{x:V,z:K,wide:lt=1})=>{let[et,R]=[V-m.x,K-m.z],H=-(et*_+R*S),vt=Math.abs(et*S-R*_),Lt=de.distance-H;return H>0&&Lt>.1?D+lt*Math.exp(-((vt/Lt/.24)**2)):D},Math.abs(z)*.002);A<M.cost&&(M={cost:A,azimuth:P})}return M.azimuth}function L(h=j()){let m;if(i!==null){let{x,z:M}=T[i];m={x,y:mt*.62,z:M,...de,azimuth:J(i)}}else{let x=n==="top"?0:mt*1.6,M=N.flatMap(({x:P,z:_})=>[[P,0,_],[P,x,_]]),z=e.clientWidth<e.clientHeight*1.5;m=s.fit(M,z&&n==="sea"?Pe:pt[n],u)}s.go(m,u,h||!c),c=!0,v&&o(),B.wake()}function W(h){let m=!v||j(),x=m?1:at(5,h),M=m?1:at(2.4,h);E||=m;let z=nt(g.direction,b.wind.direction*I),P=Math.abs(z)+Math.abs(b.wind.speed-g.speed)*.1+Math.abs(b.step-g.step)*.1;return E||=Math.abs(z)>1e-4,g.direction+=z*x,g.speed=F(g.speed,b.wind.speed,x),g.waves=F(g.waves,b.wind.waves,x),g.step=F(g.step,b.step,x),T.forEach((_,S)=>{let A=b.turbines[S],D=A.power>.01,V=D?rt(.47+(A.speed-3.5)*.075,.47,1.1):0;_.rate=F(_.rate,V,M),_.pitch=F(_.pitch,D?0:Le,M),_.power=F(_.power,A.power,x),_.possible=F(_.possible,A.possible,x),E||=Math.abs(_.thrust-A.thrust)>.001,_.thrust=F(_.thrust,A.thrust,x),_.dim=F(_.dim,A.dim?1:0,x),_.mark=F(_.mark,A.mark?1:0,x),_.state=Fe[A.state]??0;let K=(A.facing??b.wind.direction)*I+Math.PI;_.yaw+=nt(_.yaw,K)*x,j()||(_.spin-=_.rate*h),P+=Math.abs(_.power-A.power)+Math.abs(_.dim-(A.dim?1:0))+Math.abs(_.mark-(A.mark?1:0))}),P>.002}function it(h){let m=new Float32Array(N.length*4);T.forEach((x,M)=>m.set([x.x,x.z,x.thrust,Te],M*4)),t.bindFramebuffer(t.FRAMEBUFFER,r.target),t.viewport(0,0,ft,ft),t.disable(t.BLEND),t.disable(t.DEPTH_TEST),r.field.use({u_rotors:m,u_wind:h}),t.bindVertexArray(r.empty),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null)}function ct(h){let{view:m}=s,{direction:x,light:M,sky:z,deep:P}=Vt(g.step),_=ot(g.direction/I+180),S=[_.x,_.z],A=rt(1.25-z[0]*6.5,0,1),D=[e.width,e.height],V=.72+.28*A,K={u_sky:z,u_light:M,u_deep:P,u_lightDir:x};E&&it(S),E=!1,t.viewport(0,0,...D),t.clear(t.DEPTH_BUFFER_BIT),t.bindTexture(t.TEXTURE_2D,r.texture),r.sea.use({...K,u_eye:m.eye,u_forward:m.forward,u_right:m.right,u_up:m.up,u_shift:m.shift,u_res:D,u_aspect:m.aspect,u_tan:m.tan,u_speed:g.speed,u_waves:g.waves,u_wind:S,u_time:h}),t.bindVertexArray(r.empty),t.drawArrays(t.TRIANGLES,0,3),T.forEach((R,H)=>{r.turbines.data.set([R.x,R.z,R.yaw,R.spin,R.pitch,R.dim,R.mark,_t],H*8),r.rings.data.set([R.x,R.z,R.power/8,R.state,R.possible/8,R.dim,R.mark,ze],H*8)}),r.turbines.upload(),r.rings.upload();let lt=Array.from({length:Ft},(R,H)=>b.vessels[H]??{x:0,z:0,course:0,shown:!1});lt.forEach((R,H)=>{let vt=j()?0:Math.sin(h*1.1+H*2)*.04;r.vessels.data.set([R.x,R.z,R.course*I+Math.PI+vt,0,0,0,0,R.shown?Re:0],H*8)}),r.vessels.upload(),Qt(r.lights,{time:h,night:A,scale:_t,pixels:d*rt(15/Math.max(m.eye[1]/Math.sin(.44),1),.75,2.6),vessels:lt,still:j(),dims:T.map(R=>R.dim)}),r.lights.upload(),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),r.ring.use({u_matrix:m.matrix,u_ink:fe,u_alert:ke,u_warn:Ne,u_level:V}),r.rings.draw(t.TRIANGLE_STRIP,4),t.enable(t.DEPTH_TEST);let et=R=>{r.solid.use({...K,u_matrix:m.matrix,u_eye:m.eye,u_mirror:R,u_night:A,u_time:h}),r.turbines.draw(t.TRIANGLES,r.vertices.turbine),r.substation.draw(t.TRIANGLES,r.vertices.substation),r.vessels.draw(t.TRIANGLES,r.vertices.vessel)};et(-1),t.clear(t.DEPTH_BUFFER_BIT),et(1),t.depthMask(!1),r.thread.use({u_matrix:m.matrix,u_res:D,u_speed:g.speed,u_width:d*1.25,u_wind:S,u_time:h,u_ink:fe,u_level:V}),r.seeds.draw(t.TRIANGLE_STRIP,St*2),t.disable(t.DEPTH_TEST),r.glow.use({u_matrix:m.matrix,u_res:D}),r.lights.draw(t.TRIANGLE_STRIP,4),t.depthMask(!0)}let B=Ot(e,(h,m,x)=>{if(!b||!c)return!1;if(!U())return!t.isContextLost();p+=h;let M=s.step(h);if(M&&o(),!M&&v&&!j()&&p<Se)return!0;l.frame(x);let z=W(p);return p=0,ct(j()?12:12+m),v||(v=!0,o(),a()),M||z||!j()&&!l.tired}),Q=h=>h.preventDefault(),Z=()=>{y=!1,C(),E=!0,B.wake()};e.addEventListener("webglcontextlost",Q),e.addEventListener("webglcontextrestored",Z);let tt=new ResizeObserver(q);return C(),tt.observe(e),{setMoment(h){b=h,B.wake()},setInsets(h){u=h,L()},setView(h){n=h,i=null,L()},focus(h){i=h,L()},orbit(h,m){s.nudge({azimuth:-h*.005,pitch:m*.004},he),B.wake()},zoom(h){s.nudge({zoom:h},he),B.wake()},reset:()=>L(),locate(h){let{x:m,z:x}=T[h];return{base:s.project(m,0,x),hub:s.project(m,mt,x),top:s.project(m,mt*1.76,x)}},locatePoint:(h,m)=>s.project(h,.06,m),pick(h,m,x){let M=null,z=x;return N.forEach((P,_)=>{let{base:S,hub:A}=this.locate(_),D=rt(((h-S.x)*(A.x-S.x)+(m-S.y)*(A.y-S.y))/((A.x-S.x)**2+(A.y-S.y)**2+1e-6),0,1),V=Math.hypot(h-F(S.x,A.x,D),m-F(S.y,A.y,D));V<z&&([M,z]=[_,V])}),M},get azimuth(){return s.azimuth/I},destroy(){B.destroy(),tt.disconnect(),e.removeEventListener("webglcontextlost",Q),e.removeEventListener("webglcontextrestored",Z),t.getExtension("WEBGL_lose_context")?.loseContext()}}}window.BancoNorte={createScene:De};})();
