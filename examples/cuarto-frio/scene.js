/**
 * La cortina del cuarto frío: un sombreador que dibuja el pasillo y las tiras de plástico delante.
 * No sabe nada del formulario. Si no hay WebGL2, queda la imagen fija que hay debajo (corridor.jpg).
 */
const PHONE = matchMedia('(max-width: 860px)').matches;
const BLUR_SAMPLES = PHONE ? 5 : 10; // muestras del desenfoque a través del plástico
const START_OPEN = 0.8;              // coincide con la imagen fija, para que no haya salto

// room(): el pasillo por trazado de rayos contra cuatro planos. main(): las tiras, su refracción y sus brillos.
// u_open aparta la cortina, u_peek la entreabre por el centro, u_near la acerca al ratón, u_shake la sacude.
const FRAGMENT = `const int TAPS=${BLUR_SAMPLES};
vec3 room(vec2 uv){
 vec3 ro=vec3(0.,-.05,u_open*2.6),rd=normalize(vec3(uv.x,uv.y-.02,.92));
 float tx=1.75/max(abs(rd.x),1e-4),tf=.95/max(-rd.y,1e-4),tc=1.35/max(rd.y,1e-4),te=(16.-ro.z)/rd.z,t=min(min(tx,te),min(tf,tc));
 vec3 p=ro+rd*t,c;float lampz=smoothstep(.62,.5,fract(p.z/2.4))*smoothstep(0.,.1,fract(p.z/2.4));
 float glow=.62+.38*cos((p.z/2.4-.3)*6.283);
 if(t==te){c=vec3(.62,.75,.79);if(abs(p.x)<.55&&p.y<.5)c=vec3(.42,.55,.6);}
 else if(t==tx){
  float ly=(p.y+.95)/.7,fy=fract(ly),lv=floor(ly),bz=p.z/.62+lv*.37+step(0.,p.x)*3.3,id=floor(bz),fz=fract(bz);float h=hash(vec2(id,lv+step(0.,p.x)*9.));
  float hh=.5+.36*hash(vec2(id+3.,lv));
  c=vec3(.10,.17,.2);
  if(fy>.1&&fy<.1+hh&&fz>.05&&fz<.95&&h>.1){c=h<.4?vec3(.90,.92,.90):h<.68?vec3(.72,.53,.34):h<.86?vec3(.93,.80,.45):vec3(.24,.45,.60);
   float yy=(fy-.1)/hh;float kind=hash(vec2(id*1.7,lv+4.));
   if(kind<.5){ // ruedas de queso apiladas: canto redondo, cera y una etiqueta de papel
    float n=hh>.62?3.:2.,k=fract(yy*n),r=(fz-.5)/.45,rim=abs(k-.5)*2.;
    if(abs(r)<1.-.10*smoothstep(.62,1.,rim)&&rim<.95){
     float side=sqrt(max(1.-r*r,0.)),wax=hash(vec2(id,lv+floor(yy*n)*.0+7.));
     c=wax<.45?vec3(.93,.72,.30):wax<.72?vec3(.66,.16,.11):vec3(.94,.86,.66);
     c*=.42+.72*side;c*=1.-.45*smoothstep(.55,.95,rim);c+=vec3(.25)*exp(-pow((r+.35)*5.,2.))*(1.-rim);
     if(abs(r-.12)<.2&&rim<.42)c=mix(c,vec3(.97,.96,.90)*(.55+.5*side),.9);
    }else c=vec3(.08,.13,.16);
   }else{c*=.72+.35*yy;if(abs(fz-.5)<.07)c*=.86;if(fz>.62&&fz<.86&&yy>.18&&yy<.5)c=mix(c,vec3(.95),.8);}}
  else if(fy<=.09)c=vec3(.13,.33,.47)*(.8+.5*fy/.09);
  if(fract(p.z/2.48)<.045)c=vec3(.12,.30,.43);
  c*=glow*1.02;c*=mix(.55,1.,smoothstep(-.95,1.2,p.y));
 }else if(t==tf){
  c=vec3(.44,.52,.54)*(.9+.12*noise(p.xz*5.));float rl=exp(-p.x*p.x*9.)*(.35+.65*lampz);c+=vec3(.42,.5,.5)*rl*.8;
  if(abs(abs(p.x)-1.2)<.035)c=mix(c,vec3(.95,.72,.2),.8);c*=mix(.5,1.,smoothstep(1.75,1.1,abs(p.x)));
 }else{c=vec3(.40,.50,.53)*(.8+.2*step(.04,fract(p.z/1.2)));if(abs(p.x)<.17)c=mix(c,vec3(1.35,1.42,1.4),lampz);c+=vec3(.2,.25,.25)*exp(-p.x*p.x*6.)*glow;}
 return mix(c,vec3(.74,.86,.89),1.-exp(-t*.06));}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*u_res)/u_res.y;float as=u_res.x/u_res.y;float y=uv.y+.5;
 if(as>1.6)uv*=.94;float W=as+.12;const int N=15;float n=clamp(floor(W/.115),7.,15.),w=W/n,hw=w*.64;
 float low=1.-y,px=(u_pointer.x-.5)*as,off=0.,cover=0.,edge=0.,spec=0.,amb=0.,shade=0.;
 for(int i=0;i<N;i++){float k=float(i);if(k>=n)break;
  float c0=-W*.5+(k+.5)*w,sd=k<n*.5?-1.:1.,rk=sd<0.?k:n-1.-k;
  float gone=sd*(W*.5-rk*w*.16-.02);float mv=clamp(u_open*(1.15+.5*low)-abs(c0)*.12,0.,1.);
  float peek=sd*u_peek*exp(-c0*c0*18.)*(.35+.65*low)*.12;
  float push=(c0-px<0.?-1.:1.)*exp(-(c0-px)*(c0-px)*22.)*u_near*.075*low;
  float c=mix(c0,gone,mv)+peek+push+low*low*(.008*sin(u_time*.7+k*1.7)+.05*u_shake*sin(k*2.3+u_time*9.));
  float s=(uv.x-c)/hw,a=smoothstep(1.,1.-2.2/(hw*u_res.y),abs(s));if(a>0.){float ft=mod(k,2.),clear=1.-.62*exp(-c0*c0*14.);
   off+=a*s*abs(s)*.019*(.7+.3*ft);cover+=a*clear;edge+=a*smoothstep(.88,.99,abs(s))*(s<0.?.55+.45*ft:-.5);
   spec+=a*(.25+.75*ft)*(exp(-pow((s+.42+.05*sin(uv.y*3.+k))*7.,2.))*.5+exp(-pow((s-.55)*14.,2.))*.22)*(.35+.65*smoothstep(.1,1.,y));
   shade+=a*smoothstep(.55,1.,s)*.13;amb+=(k<.5||k>n-1.5)?a:0.;
   spec+=a*.05*smoothstep(.6,.85,noise(vec2(s*9.+k*7.,uv.y*2.2)))*low;}}
 vec2 q=uv+vec2(off,off*.12);vec3 col=vec3(0.);float b=.0030*cover+.0006;
 for(int j=0;j<TAPS;j++){float g=float(j)*2.39996;col+=room(q+vec2(cos(g),sin(g))*b*sqrt((float(j)+.5)/float(TAPS)));}col/=float(TAPS);
 float mist=fbm(vec2(uv.x*2.5-u_time*.05,uv.y*4.+u_time*.02))*smoothstep(.1,-.5,uv.y)*.38;col=mix(col,vec3(.74,.86,.89),mist);
 float cv=min(cover,2.);col=mix(col,vec3(.80,.905,.925),.13*cv);col*=1.-shade;
 col=mix(col,col*vec3(1.12,.80,.34)+vec3(.12,.06,0.),min(amb,1.)*.8);
 col+=vec3(.9,1.,1.)*(spec*.20+max(edge,0.)*.24)+min(edge,0.)*.28;
 float rail=smoothstep(.945,.95,y);vec3 rm=mix(vec3(.42,.5,.53),vec3(.9,.95,.96),smoothstep(.95,.975,y)*smoothstep(1.,.98,y));vec2 bl=vec2(fract((uv.x+W*.5)/w)-.5,(y-.972)/w);rm*=1.-.6*smoothstep(.10,.08,length(bl));col=mix(col,rm,rail);col*=1.-.35*smoothstep(.90,.945,y)*(1.-rail);
 outColor=vec4(finish(col,.012),1.);}`;

function mountScene(canvas) {
    const curtain = Rich.shader(canvas, {
        values: { u_open: Rich.isReduced() ? 0 : START_OPEN, u_peek: 0, u_near: 0, u_shake: 0 },
        maxDpr: PHONE ? 1.5 : 1.25,
        rest: 20,
        fragment: FRAGMENT,
    });
    if (!curtain) return null;

    const shake = (amount, ms) => {
        curtain.set('u_shake', amount);
        setTimeout(() => curtain.set('u_shake', 0), ms);
    };
    canvas.addEventListener('pointerenter', () => curtain.set('u_near', 1));
    canvas.addEventListener('pointerleave', () => curtain.set('u_near', 0));
    curtain.set('u_open', 0);

    return {
        nudge: () => shake(0.35, 160),
        peek: (on) => curtain.set('u_peek', on ? 1 : 0),
        refuse() {
            curtain.set('u_peek', -0.5);
            shake(1, 260);
            setTimeout(() => curtain.set('u_peek', 0), 260);
        },
        enter() {
            curtain.set('u_peek', 0);
            curtain.set('u_open', 1);
        },
        destroy: curtain.destroy,
    };
}
