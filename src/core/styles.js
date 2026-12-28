// Each style is one full-resolution fragment shader reading the low-res scene buffers.
// cell   : output pixels per scene pixel      smooth : multisampled, linear-filtered buffers
const HEAD = `
uniform sampler2D tC,tN,tD,tB,tG; uniform vec2 uRes,uGrid; uniform float uCell,uU,uNear,uFar,uPalN,uGlow,uDither; uniform vec3 uPal[48]; uniform vec3 uInk,uPaper,uA1,uA2,uA3;
varying vec2 vUv;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 knee(vec3 c){return min(c,vec3(.72))+(1.-exp(-max(c-.72,0.)*1.6))*.28;}
vec3 srgb(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 lab(vec3 c){float l=pow(max(.4122214708*c.r+.5363325363*c.g+.0514459929*c.b,0.),1./3.),m=pow(max(.2119034982*c.r+.6806995451*c.g+.1073969566*c.b,0.),1./3.),s=pow(max(.0883024619*c.r+.2817188376*c.g+.6299787005*c.b,0.),1./3.);
 return vec3(.2104542553*l+.7936177850*m-.0040720468*s,1.9779984951*l-2.4285922050*m+.4505937099*s,.0259040371*l+.7827717662*m-.8086757660*s);}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);} float b8(vec2 a){return b4(.5*a)*.25+b2(a);}
vec2 cellId(){return floor(vUv*uGrid);} vec2 cuv(vec2 id){return (id+.5)/uGrid;}
vec3 C(vec2 id){return knee(texture2D(tC,cuv(id)).rgb);}
float Z(vec2 uv){float d=texture2D(tD,uv).r; float n=d*2.-1.; return 2.*uNear*uFar/(uFar+uNear-n*(uFar-uNear));}
vec3 quant(vec3 c,vec2 id,float amt){ vec3 L=lab(c); L.x+=(b4(id)-.47)*amt; float best=1e9; vec3 r=c; for(int i=0;i<48;i++){ if(float(i)>=uPalN) break; vec3 d=lab(uPal[i])-L; d.yz*=1.25; float e=dot(d,d); if(e<best){best=e;r=uPal[i];} } return r; }
float edge(vec2 uv,vec2 px){ vec3 n=texture2D(tN,uv).rgb; float z=Z(uv),e=0.,zz=0.; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(-1,0):vec2(0,-1); vec3 m=texture2D(tN,uv+o*px).rgb; e=max(e,distance(n,m)); float q=Z(uv+o*px); zz=max(zz,(q-z)/z);} return max(smoothstep(.35,.6,e),smoothstep(.012,.022,zz)); }
vec3 bloom(){return texture2D(tB,vUv).rgb*uGlow;}
`;
const S = (o) => o;
export const STYLES = {
  pixel: S({ label: 'Dithered pixel art', cell: 4, glow: 0.9, dither: 0.075, frag: `void main(){vec2 id=cellId(); vec3 c=quant(C(id),id,uDither); c+=bloom()*.8; gl_FragColor=vec4(srgb(knee(c)),1.);}` }),

  onebit: S({ label: '1-bit ink', cell: 3, normals: true, glow: 0.5, dither: 1, inks: ['#0b0f14', '#f4efdc'], frag: `void main(){vec2 id=cellId(); vec2 uv=cuv(id); vec3 c=texture2D(tC,uv).rgb; float l=pow(clamp(lum(c)*1.25,0.,1.),.52); l=smoothstep(.12,.92,l); l+=lum(texture2D(tB,uv).rgb)*uGlow; float e=edge(uv,1./uGrid);
    float v=step(b8(id)*.96+.02,l); v=mix(v,l>.62?0.:1.,step(.5,e)*step(.02,l+.02)); gl_FragColor=vec4(mix(uInk,uPaper,v),1.);}` }),

  riso: S({ label: 'Three-ink riso print', cell: 1.5, smooth: true, glow: 0, inks: ['#1f3fa8', '#fbf3e2', '#ff4f7b', '#ffd23a'], frag: `float dotp(vec2 p,float a,float v,float s){float c=cos(a),n=sin(a);p=mat2(c,-n,n,c)*p/s;vec2 f=fract(p)-.5;float r=sqrt(v)*.74;return smoothstep(r+.09,r-.09,length(f))*step(.015,v);}
    vec3 T(vec2 o){return srgb(knee(texture2D(tC,vUv+o/uRes).rgb));}
    void main(){vec2 p=vUv*uRes; float g=vn(p*.9)*.5+vn(p*.23)*.5; vec3 a=T(vec2(0.)),b=T(vec2(4.,-2.5)),d=T(vec2(-3.,-3.));
     float mn=min(a.r,min(a.g,a.b)); float k=1.-max(a.r,max(a.g,a.b)); float cy=clamp((1.-a.r)*.95+k*.35,0.,1.); float mg=clamp((1.-b.g)*1.05-(1.-b.r)*.18,0.,1.); float ye=clamp((1.-d.b)*1.0-(1.-d.r)*.12,0.,1.);
     float s=6.; float I1=dotp(p,.26,cy*cy*.55+cy*.45,s),I2=dotp(p,1.31,mg,s),I3=dotp(p,.0,ye,s);
     I1*=.93-.22*smoothstep(.55,.8,g);I2*=.94-.2*smoothstep(.5,.8,vn(p*.7+40.));I3*=.96-.12*g;
     vec3 c=uPaper*(1.-.035*g); c*=mix(vec3(1.),uA2,I3);c*=mix(vec3(1.),uA1,I2);c*=mix(vec3(1.),uInk*1.05,I1); gl_FragColor=vec4(c,1.);}` }),

  ascii: S({ label: 'Terminal glyphs', cell: 1, glyph: [7.5, 12.5], glow: 0.55, dither: 0.05, normals: true, frag: `void main(){vec2 id=cellId(); vec2 f=fract(vUv*uGrid); vec3 c=C(id); float l=pow(lum(c),.42); float n=16.; float k=floor(clamp(l*1.12-.05+ (hash(id)-.5)*.05,0.,.999)*n);
     float g=texture2D(tG,vec2((k+f.x)/n,f.y)).r; vec3 q=c/max(max(c.r,max(c.g,c.b)),.001); q=mix(q,vec3(1.),.08)*(.35+.75*l); vec3 o=lin(uInk)+c*.13+q*g; o+=bloom()*.55; gl_FragColor=vec4(srgb(knee(o)),1.);}` }),

  crt: S({ label: 'Arcade tube', cell: 4, glow: 0.75, dither: 0.06, frag: `vec3 G(vec2 u){vec2 id=floor(u*uGrid);return quant(C(id),id,uDither);}
    void main(){vec2 q=vUv*2.-1.; q*=1.+dot(q.yx*q.yx,vec2(.018,.03)); vec2 u=q*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){gl_FragColor=vec4(.012,.01,.018,1.);return;}
     float o=1./uGrid.x; vec3 c=vec3(G(u+vec2(o*.6,0.)).r,G(u).g,G(u-vec2(o*.6,0.)).b); vec3 c2=G(u-vec2(o,0.)); c=mix(c,c2,.18);
     c+=texture2D(tB,u).rgb*uGlow; float s=fract(u.y*uGrid.y); float sl=.56+.44*smoothstep(0.,.35,s)*smoothstep(1.,.65,s); float m=mod(gl_FragCoord.x,3.); vec3 mk=m<1.?vec3(1.18,.86,.86):m<2.?vec3(.86,1.18,.86):vec3(.86,.86,1.18);
     c*=sl*mk*1.38; float v=smoothstep(1.45,.45,length(q*vec2(.92,.92))); c*=mix(.45,1.,v); gl_FragColor=vec4(srgb(knee(c)),1.);}` }),

  etch: S({ label: 'Etching with colour wash', cell: 1.5, smooth: true, normals: true, glow: 0, inks: ['#2a2430', '#f6eedd'], frag: `float ln(vec2 p,float a,float s,float w){float c=cos(a),n=sin(a);p=mat2(c,-n,n,c)*p;p.y+=(vn(p*.018)-.5)*9.;float d=abs(fract(p.y/s)-.5)*2.;return smoothstep(w+.22,w-.12,1.-d);}
    void main(){vec2 p=vUv*uRes; vec2 wb=(vec2(vn(p*.03),vn(p*.03+70.))-.5)*4.; vec2 uv=vUv+wb/uRes; vec3 c=knee(texture2D(tC,uv).rgb); vec3 s=srgb(c); float l=pow(lum(c),.45);
     float g=vn(p*.6)*.5+vn(p*.11)*.5; float h=0.; h=max(h,ln(p,.72,7.,(.8-l)*1.0)*step(l,.78)); h=max(h,ln(p,-.6,7.,(.56-l)*1.3)*step(l,.55)); h=max(h,ln(p,.05,6.,(.36-l)*1.6)*step(l,.36));
     float e=max(edge(uv,1.6/uRes),edge(uv,.8/uRes)*.8); float mx=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b)); float sat=mx-mn; vec3 wash=mix(vec3(1.),s/max(mx,.01),.5+.4*smoothstep(.1,.5,sat)); wash=mix(vec3(1.),wash,.62+.3*vn(p*.012+5.));
     vec3 o=uPaper*(1.-.05*g)*wash; o=mix(o,uInk,h*.62); o=mix(o,uInk,e*.92); float vg=smoothstep(.62,.5,max(abs(vUv.x-.5),abs(vUv.y-.5))); gl_FragColor=vec4(o*mix(.94,1.,vg),1.);}` }),

  mini: S({ label: 'Tilt-shift miniature', cell: 1, smooth: true, glow: 0.35, frag: `void main(){float f=abs(vUv.y-.47); float z=Z(vUv); float r=smoothstep(.13,.5,f)*13.*uRes.y/1080.; vec3 c=vec3(0.);float w=0.; for(int i=0;i<40;i++){float k=float(i)+.5;float q=sqrt(k/40.);float a=k*2.39996;vec2 o=vec2(cos(a),sin(a))*q*r/uRes;vec3 s=min(texture2D(tC,vUv+o).rgb,vec3(3.));float g=1.+lum(s)*1.2;c+=s*g;w+=g;} c/=w; c+=bloom(); 
     c=(c*(2.51*c*.62+.03))/(c*.62*(2.43*c*.62+.59)+.14)*.62*1.18; float l=lum(c); c=mix(vec3(l),c,1.14); vec2 q=vUv-.5; c*=1.-dot(q,q)*.55; c+= (hash(gl_FragCoord.xy+floor(uU*480.))-.5)*.012; gl_FragColor=vec4(srgb(c),1.);}` }),

  lcd: S({ label: 'Four-tone handheld', cell: 4.5, glow: 0, dither: 1, normals: true, inks: ['#1d3318', '#b9c843', '#4a6b2a', '#83992f'], frag: `float tone(vec2 id){vec2 uv=cuv(id);float l=pow(clamp(lum(texture2D(tC,uv).rgb)*1.2,0.,1.),.45);l=smoothstep(.08,.96,l);float e=step(.5,edge(uv,1./uGrid));float t=floor(clamp(l*3.+(b4(id)-.47)*.62+.5,0.,3.));return e>.5?0.:t;}
    void main(){vec2 id=cellId(),f=fract(vUv*uGrid); float t=tone(id); vec3 c=t<.5?uInk:t<1.5?uA1:t<2.5?uA2:uPaper; float sh=tone(floor(vUv*uGrid+vec2(-.35,.35))); c*=1.-.10*step(sh+.5,t); float gap=step(f.x,.14)+step(f.y,.14); c=mix(c,mix(uPaper,uA2,.35),min(gap,1.)*.34); vec2 q=vUv-.5; c*=1.03-dot(q,q)*.3; gl_FragColor=vec4(c,1.);}` }),

  blueprint: S({ label: 'Drafting blueprint', cell: 1, smooth: true, normals: true, glow: 0.25, inks: ['#0f3f8f', '#eaf4ff'], frag: `void main(){vec2 p=vUv*uRes; float g=vn(p*.5)*.6+vn(p*.05)*.4; vec3 bg=uInk*(.88+.2*g); vec2 q=p/uRes.y*1080.; vec2 g1=abs(fract(q/24.)-.5),g2=abs(fract(q/120.)-.5); float gr=max(smoothstep(.47,.5,max(g1.x,g1.y))*.10,smoothstep(.490,.498,max(g2.x,g2.y))*.2);
     vec2 w=(vec2(vn(p*.02),vn(p*.02+9.))-.5)*1.6; vec2 uv=vUv+w/uRes; vec3 c=texture2D(tC,uv).rgb; float l=pow(clamp(lum(c),0.,1.),.45); float d=texture2D(tD,uv).r; float on=step(d,.9999);
     float e=max(edge(uv,1.1/uRes),edge(uv,2./uRes)*.7); float hh=smoothstep(.36,.2,abs(fract((p.x+p.y)/8.)-.5)); vec3 o=mix(bg,uPaper,gr*(1.-on*.6)); vec3 tint=srgb(c/max(max(c.r,max(c.g,c.b)),.001)); float sat=max(tint.r,max(tint.g,tint.b))-min(tint.r,min(tint.g,tint.b)); float warm=smoothstep(.0,.25,tint.r-tint.b);
     o=mix(o,uInk*.72,on*.55*(1.-l)); o=mix(o,uPaper,on*hh*smoothstep(.55,.95,l)*.20); o=mix(o,mix(uPaper,tint,.75),on*warm*sat*.62); o=mix(o,uPaper,on*smoothstep(.66,.76,l)*(1.-warm)*.86); o=mix(o,uInk*.8,e*on*smoothstep(.66,.76,l)*(1.-warm)); o=mix(o,uPaper,e*(.82+.18*g)*(1.-smoothstep(.66,.76,l)*(1.-warm)*on)); o+=bloom()*.6; gl_FragColor=vec4(o,1.);}` }),

  stitch: S({ label: 'Cross-stitch', cell: 7.5, glow: 0, dither: 0.035, inks: ['#efe6d2', '#fbf6ea'], frag: `void main(){vec2 id=cellId(),f=fract(vUv*uGrid); vec2 p=vUv*uRes; vec3 raw=C(id); float bgk=step(.99999,texture2D(tD,cuv(id)).r); vec3 c=srgb(quant(raw,id,uDither));
     vec2 h=f-.5; float hole=smoothstep(.16,.07,length(fract(f+.5)-.5)); float wv=.5+.25*sin(p.x*2.1)+.25*sin(p.y*2.1); vec3 fab=mix(uInk,uPaper,wv*.7)*(1.-.45*hole);
     float a=abs(h.x-h.y)*.7071,b=abs(h.x+h.y)*.7071; float w=.235; float la=max(abs(h.x+h.y),0.)*.7071, lb=abs(h.x-h.y)*.7071; float A=smoothstep(w,w-.06,a)*smoothstep(.71,.62,la),B=smoothstep(w,w-.06,b)*smoothstep(.71,.62,lb);
     float tw1=.86+.14*sin((h.x+h.y)*34.+(h.x-h.y)*22.),tw2=.86+.14*sin((h.x-h.y)*34.-(h.x+h.y)*22.); float r1=1.-.5*pow(a/w,2.),r2=1.-.5*pow(b/w,2.); float v=.94+.12*hash(id);
     vec3 o=fab*(1.-.28*max(A,B)*(1.-bgk)); vec3 ta=c*v*tw1*(.68+.42*r1),tb=c*v*tw2*(.72+.44*r2); o=mix(o,ta*.86,A); o=mix(o,o*.72,smoothstep(w+.12,w,b)*A*(1.-B)); o=mix(o,tb,B); o=mix(o,fab,bgk); gl_FragColor=vec4(o,1.);}` }),

  papercut: S({ label: 'Layered paper cut', cell: 1, smooth: true, normals: true, glow: 0, frag: `void main(){vec2 p=vUv*uRes; float sc=uRes.y/1080.; float g=vn(p*.8/sc)*.45+vn(p*.2/sc)*.3+vn(p*vec2(.04,.5)/sc)*.25; float z=Z(vUv); float isbg=step(.9999,texture2D(tD,vUv).r); vec3 c=knee(texture2D(tC,vUv).rgb); vec3 L=lab(c); float st=9.; L.x=isbg>.5?L.x:(floor(L.x*st)+.5)/st; vec3 q=srgb(c*pow(max(L.x,.02)/max(lab(c).x,.02),3.));
     float sh=0.; for(int i=1;i<=14;i++){float k=float(i)/14.; vec2 o=vec2(-10.,14.)*k*sc/uRes; float a=hash(p+float(i))*1.6; float zz=Z(vUv+o+vec2(cos(a*4.),sin(a*4.))*2.2*sc/uRes); sh+=step(.35,z-zz)*(1.-k*.55);} sh=clamp(sh/7.,0.,1.);
     float hi=0.; vec2 e=vec2(1.6,-1.8)*sc/uRes; hi=smoothstep(.2,.5,Z(vUv-e)-z)*(1.-isbg); q*=.955+.09*g; q=mix(q,q*vec3(.52,.48,.62),sh*.62); q=mix(q,vec3(1.),hi*.42); gl_FragColor=vec4(q,1.);}` }),

  led: S({ label: 'LED matrix wall', cell: 8, glow: 0.8, dither: 0.03, frag: `void main(){vec2 id=cellId(),f=fract(vUv*uGrid)-.5; vec3 c=C(id); vec3 q=quant(c,id,uDither); float l=pow(max(q.r,max(q.g,q.b)),.4); float r=.2+.27*l; float d=length(f); float m=smoothstep(r+.08,r-.05,d); vec3 o=vec3(.006,.007,.012)+vec3(.012)*smoothstep(.36,.3,d); o+=q*m*(1.25+.5*smoothstep(.3,.0,d)); o+=bloom()*.7; gl_FragColor=vec4(srgb(knee(o)),1.);}` }),

  comic: S({ label: 'Comic book', cell: 1, smooth: true, normals: true, glow: 0, inks: ['#1a1626', '#fff8e6'], frag: `void main(){vec2 p=vUv*uRes; float sc=uRes.y/1080.; vec3 c=knee(texture2D(tC,vUv).rgb); float bg=step(.9999,texture2D(tD,vUv).r); vec3 L=lab(c); float st=5.; float x=floor(L.x*st+.35)/st; vec3 q=srgb(c*pow(max(x,.05)/max(L.x,.05),2.4)); float mx=max(q.r,max(q.g,q.b)),mn=min(q.r,min(q.g,q.b)); q=mix(vec3((mx+mn)*.5),q,1.22); 
     float s=9.*sc; vec2 r=mat2(.8,-.6,.6,.8)*p/s; float d=length(fract(r)-.5); float dark=clamp(.72-L.x,0.,.6); float dots=smoothstep(.09,-.09,d-sqrt(dark)*.62)*(1.-bg); q=mix(q,q*vec3(.5,.42,.62),dots*.8);
     vec2 b=(vUv-vec2(.5,.45))*vec2(uRes.x/uRes.y,1.); float ray=step(.5,fract(atan(b.y,b.x)*2.8648)); float bd=smoothstep(.1,-.1,d-(.12+.42*smoothstep(.2,.8,length(b)))); q=mix(q,mix(q*1.06,q*.93,ray),bg); q=mix(q,q*.86,bg*bd);
     float e=max(edge(vUv,1.5*sc/uRes),edge(vUv,.7*sc/uRes)); q=mix(q,uInk,smoothstep(.25,.6,e)); q*=.985+.03*vn(p*.7); gl_FragColor=vec4(clamp(q,0.,1.),1.);}` }),

  chalk: S({ label: 'Chalk on a blackboard', cell: 1, smooth: true, normals: true, glow: 0, inks: ['#22332e', '#f3f1e6'], frag: `float st(vec2 p,float a,float w){float c=cos(a),n=sin(a);p=mat2(c,-n,n,c)*p;p.y+=(vn(p*.03)-.5)*6.;return smoothstep(.5-w*.5-.12,.5-w*.5+.12,abs(fract(p.y/9.)-.5)*-1.+.5+w*.5-.25+vn(p*vec2(.05,.5))*.25);}
    void main(){float sc=uRes.y/1080.; vec2 p=vUv*uRes/sc; vec2 w=(vec2(vn(p*.045),vn(p*.045+31.))-.5)*4.5*sc; vec2 uv=vUv+w/uRes; vec3 c=knee(texture2D(tC,uv).rgb); float bg=step(.9999,texture2D(tD,uv).r); float l=pow(clamp(lum(c),0.,1.),.42); vec3 s=srgb(c); float mx=max(s.r,max(s.g,s.b)); s=mix(vec3(1.),s/max(mx,.02),.8);
     float grain=vn(p*.95)*.55+vn(p*2.1)*.45; float dust=vn(p*.012)*.6+vn(p*.05)*.4; vec3 o=uInk*(.86+.22*dust)+.018*grain; float fill=st(p,.78,smoothstep(.0,.8,l))*smoothstep(.2,.55,grain+.16); o=mix(o,s*.94,fill*(1.-bg)*(.42+.58*l)); 
     float e=max(edge(uv,1.9*sc/uRes),edge(uv,1.*sc/uRes)); o=mix(o,uPaper,e*smoothstep(.22,.5,grain+.1)*.95); o=mix(o,uPaper,bg*smoothstep(.7,.95,l)*smoothstep(.45,.7,grain)*.12); vec2 q=vUv-.5; o*=1.04-dot(q,q)*.35; gl_FragColor=vec4(o,1.);}` }),

  thermal: S({ label: 'Heat camera', cell: 3, glow: 0.35, normals: true, frag: `vec3 heat(float t){t=clamp(t,0.,1.);vec3 a=vec3(.03,.02,.16),b=vec3(.26,.05,.55),c=vec3(.82,.1,.42),d=vec3(1.,.48,.1),e=vec3(1.,.9,.3),f=vec3(1.,1.,.93);return t<.2?mix(a,b,t/.2):t<.42?mix(b,c,(t-.2)/.22):t<.64?mix(c,d,(t-.42)/.22):t<.86?mix(d,e,(t-.64)/.22):mix(e,f,(t-.86)/.14);}
    void main(){vec2 id=cellId(),uv=cuv(id); vec3 c=knee(texture2D(tC,uv).rgb); float bg=step(.9999,texture2D(tD,uv).r); vec3 s=srgb(c); float warm=clamp((s.r-s.b)*.55+.5,0.,1.); float l=pow(clamp(lum(c),0.,1.),.42); float t=mix(l*.62+warm*.42-.12,.06+l*.13,bg); t+=lum(texture2D(tB,uv).rgb)*uGlow*.35*(1.-bg); t+=(hash(id+floor(uU*96.))-.5)*.035; float e=edge(uv,1./uGrid); vec3 o=heat(t); o=mix(o,o*.45,e*.6*(1.-bg));
     o*=.94+.06*step(.5,fract(vUv.y*uGrid.y*.5)); vec2 q=abs(vUv-.5)*uRes/uRes.y*1080.; float bar=step(vUv.x,.965)*step(.945,vUv.x)*step(.18,vUv.y)*step(vUv.y,.82); o=mix(o,heat((vUv.y-.18)/.64),bar); float x=max(step(q.x,1.2)*step(q.y,26.),step(q.y,1.2)*step(q.x,26.))*step(7.,max(q.x,q.y)); o=mix(o,vec3(1.),x*.85); gl_FragColor=vec4(o,1.);}` }),
};
export const styleHead = HEAD;
