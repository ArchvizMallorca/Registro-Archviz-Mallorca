/* CRISTAL LÍQUIDO
   Safari de iPhone no permite refractar con CSS, así que cada elemento .glass lleva un
   <canvas> donde un shader dibuja el fondo deformado en el borde, como una lente.
   Glass.set({tint:0..1, bg:'foto'|'oscuro'}) cambia el aspecto; Glass.wake() redibuja. */
var Glass=(function(){
  var scene=document.getElementById('scene'),sx=scene.getContext('2d');
  var half=document.createElement('canvas'),hx=half.getContext('2d');
  var gc=document.createElement('canvas'),gl=null,U={},texA,texB;
  var view=document.getElementById('view'),touching=false,mt=0;
  var img=new Image(),W=0,H=0,D=1,opt={tint:.22,bg:'foto'},until=0,running=false,ver=0,ok=false;
  var VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS=[
  'precision highp float;',
  'uniform sampler2D A,B;uniform vec2 res,org,view;uniform float dpr,rad,tint,lit,ring;',
  'vec3 tap(vec2 p,float r){',
  '  vec3 s=vec3(0.);float a=0.;',
  '  for(int i=0;i<20;i++){float k=sqrt((float(i)+.5)/20.)*r;s+=texture2D(B,clamp((org+p+vec2(cos(a),sin(a))*k)/view,0.,1.)).rgb;a+=2.39996;}',
  '  s/=20.;vec3 h=texture2D(A,clamp((org+p)/view,0.,1.)).rgb;return mix(h,s,smoothstep(.5,3.,r));}',
  'void main(){',
  '  vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr,c=p-res*.5,q=abs(c)-res*.5+rad,sg=vec2(c.x<0.?-1.:1.,c.y<0.?-1.:1.);',
  '  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;',
  '  vec2 n=(q.x>0.&&q.y>0.)?normalize(q)*sg:(q.x>q.y?vec2(sg.x,0.):vec2(0.,sg.y));',
  '  float bez=min(24.,min(res.x,res.y)*.4),t=clamp(1.+d/bez,0.,1.);',
  '  float lens=(1.-sqrt(max(0.,1.-t*t)))*(30.+bez*.9);',
  '  vec2 base=p-c*.03;float bl=mix(5.+tint*16.,2.+tint*7.,t);',
  '  vec3 col=vec3(tap(base-n*lens*1.07,bl).r,tap(base-n*lens,bl).g,tap(base-n*lens*.93,bl).b);',
  // iOS 27 comprime los brillos del fondo para que el texto blanco se lea siempre
  '  float cap=mix(.47,.27,tint);col=cap*(1.-exp(-col*1.25/cap));',
  '  col=mix(col,vec3(.17,.17,.18),tint*.62)+.03+lit*.10;',
  '  col+=.05*(1.-smoothstep(0.,res.y*.6,p.y));',
  '  vec2 L=normalize(vec2(-.55,-.83));float f=dot(n,L),k=f*f*(f>0.?1.:.75);',
  '  float line=smoothstep(1.15,.15,abs(d+.75));',
  '  col+=line*(.07+.66*k)+pow(t,5.)*.16*k;',
  '  col-=smoothstep(3.6,1.8,abs(d+3.4))*.05*(1.-k);',
  '  float al=1.-smoothstep(-.7,.3,d);if(ring>.5)al*=max(lit,smoothstep(.0,.6,t));gl_FragColor=vec4(clamp(col,0.,1.)*al,al);}'].join('\n');

  function init(){
    gl=gc.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
    if(!gl)return fail();
    function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o;}
    var P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);
    if(!gl.getProgramParameter(P,gl.LINK_STATUS))return fail();
    gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    var a=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    ['A','B','res','org','view','dpr','rad','tint','lit','ring'].forEach(function(n){U[n]=gl.getUniformLocation(P,n);});
    function tx(i){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
      [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(x){gl.texParameteri(gl.TEXTURE_2D,x[0],x[1]);});return t;}
    texA=tx(0);texB=tx(1);gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);
    ok=true;document.documentElement.classList.remove('sin-webgl');
  }
  function fail(){ok=false;document.documentElement.classList.add('sin-webgl');}

  function grad(y0,y1,a,b){var g=sx.createLinearGradient(0,y0*H,0,y1*H);g.addColorStop(0,a);g.addColorStop(1,b);sx.fillStyle=g;sx.fillRect(0,0,W,H);}
  function drawScene(){
    W=innerWidth;H=innerHeight;D=Math.min(2,window.devicePixelRatio||1);
    scene.width=W*D;scene.height=H*D;sx.setTransform(D,0,0,D,0,0);
    sx.fillStyle='#0c0c0d';sx.fillRect(0,0,W,H);
    var dark=opt.bg==='oscuro';
    if(dark){grad(0,.36,'#000','#303031');grad(.36,.72,'rgba(18,18,19,0)','#121213');}
    if(img.naturalWidth){
      var s=Math.max(W/img.naturalWidth,H/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;
      sx.globalAlpha=dark?.07:1;sx.drawImage(img,(W-w)*.47,(H-h)*.5,w,h);sx.globalAlpha=1;
    }
    if(!dark){sx.fillStyle='rgba(0,0,0,.13)';sx.fillRect(0,0,W,H);grad(0,.3,'rgba(0,0,0,.74)','rgba(0,0,0,0)');grad(.08,.36,'rgba(0,0,0,.46)','rgba(0,0,0,0)');grad(.7,1,'rgba(0,0,0,0)','rgba(0,0,0,.62)');}
    // reducir por mitades sucesivas: suaviza los fondos con mucho detalle (roca, vegetación)
    var a=scene,w2=scene.width,h2=scene.height,c2;
    while(w2>W/2.5){w2=Math.ceil(w2/2);h2=Math.ceil(h2/2);c2=document.createElement('canvas');c2.width=w2;c2.height=h2;c2.getContext('2d').drawImage(a,0,0,w2,h2);a=c2;}
    half.width=w2;half.height=h2;hx.drawImage(a,0,0);
    if(ok){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texA);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,scene);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texB);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,half);}
    strip('ft',true);strip('fb',false);
    var st=document.documentElement.style;match(st);
    ver++;
  }
  /* El cristal de base (CSS) copia la curva de color del shader: la recta que mejor se ajusta a ella.
     Así, al parar de deslizar, el color no salta. */
  function match(st){
    var t=opt.tint,cap=.47+(.27-.47)*t,n=0,a=0,b=0,aa=0,ab=0,c,y,s,k;
    for(c=.04;c<=.56;c+=.04){y=cap*(1-Math.exp(-c*1.25/cap));y+=(.172-y)*t*.62+.03;n++;a+=c;b+=y;aa+=c*c;ab+=c*y;}
    s=(n*ab-a*b)/(n*aa-a*a);k=(b-s*a)/n;
    st.setProperty('--fk',(s/.65).toFixed(3));st.setProperty('--fg',Math.round(k/.35*255));st.setProperty('--fr',(7+t*9).toFixed(1)+'px');
  }
  /* Trozo de fondo con transparencia progresiva, para que la lista se funda en los bordes. */
  function strip(id,top){
    var c=document.getElementById(id),h=c.offsetHeight,y=top?0:H-h,x,g;if(!h)return;
    c.width=W*D;c.height=h*D;x=c.getContext('2d');x.drawImage(scene,0,y*D,W*D,h*D,0,0,W*D,h*D);
    g=x.createLinearGradient(0,0,0,h*D);
    (top?[[0,1],[1-32/h,1],[1,0]]:[[0,0],[76/h,.72],[110/h,1],[1,1]]).forEach(function(s){g.addColorStop(s[0],'rgba(0,0,0,'+s[1]+')');});
    x.globalCompositeOperation='destination-in';x.fillStyle=g;x.fillRect(0,0,W*D,h*D);
  }
  /* En movimiento no se recalcula la refracción; al parar se redibuja en su sitio y vuelve. */
  function move(ms){view.classList.add('moving');clearTimeout(mt);mt=setTimeout(rest,ms||150);}
  function rest(){if(touching){mt=setTimeout(rest,120);return;}if(!view.classList.contains('moving'))return;view.classList.remove('moving');paint();wake();}
  view.addEventListener('scroll',function(){move();},{passive:true});
  addEventListener('touchstart',function(){touching=true;},{passive:true});
  ['touchend','touchcancel'].forEach(function(n){addEventListener(n,function(e){touching=e.touches.length>0;},{passive:true});});
  function paint(){
    if(!ok)return;var still=view.classList.contains('moving');
    var els=document.querySelectorAll('.glass'),jobs=[],mw=gc.width,mh=gc.height;
    els.forEach(function(e){
      if(still&&view.contains(e))return;
      var r=e.getBoundingClientRect(),w=e.offsetWidth,h=e.offsetHeight;
      if(!w||!h||r.bottom<-160||r.top>H+160)return;
      var lit=e.matches('button:active')?1:0,key=[r.left.toFixed(1),r.top.toFixed(1),w,h,lit,ver].join();
      if(e._k===key&&e._c&&e._c.isConnected)return;e._k=key;
      if(!e._c||!e._c.isConnected){e._c=document.createElement('canvas');e._c.className='gc';e._c.setAttribute('aria-hidden','true');e.insertBefore(e._c,e.firstChild);}
      var j={c:e._c,x:r.left,y:r.top,w:w,h:h,pw:Math.round(w*D),ph:Math.round(h*D),lit:lit,ring:view.contains(e)?1:0,rad:Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius)||0,w/2,h/2)};
      mw=Math.max(mw,j.pw);mh=Math.max(mh,j.ph);jobs.push(j);
    });
    if(!jobs.length)return;
    if(mw>gc.width||mh>gc.height){gc.width=mw;gc.height=mh;}
    gl.uniform2f(U.view,W,H);gl.uniform1f(U.dpr,D);gl.uniform1f(U.tint,opt.tint);
    jobs.forEach(function(j){
      gl.viewport(0,0,j.pw,j.ph);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.res,j.w,j.h);gl.uniform2f(U.org,j.x,j.y);gl.uniform1f(U.rad,j.rad);gl.uniform1f(U.lit,j.lit);gl.uniform1f(U.ring,j.ring);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(j.c.width!==j.pw||j.c.height!==j.ph){j.c.width=j.pw;j.c.height=j.ph;}
      var x=j.c.getContext('2d');x.globalCompositeOperation='copy';x.drawImage(gc,0,gc.height-j.ph,j.pw,j.ph,0,0,j.pw,j.ph);
    });
  }
  function frame(){paint();if(performance.now()<until)requestAnimationFrame(frame);else running=false;}
  function wake(ms){until=Math.max(until,performance.now()+(ms||600));if(!running){running=true;requestAnimationFrame(frame);}}
  gc.addEventListener('webglcontextlost',function(e){e.preventDefault();ok=false;});
  gc.addEventListener('webglcontextrestored',function(){init();drawScene();wake();});
  addEventListener('resize',function(){drawScene();wake();});
  ['scroll','pointerdown','pointermove','pointerup','pointercancel','transitionrun','animationstart'].forEach(function(n){addEventListener(n,function(){wake();},{capture:true,passive:true});});
  document.addEventListener('visibilitychange',function(){if(!document.hidden){drawScene();wake();}});
  img.onload=function(){drawScene();paint();wake();};
  init();drawScene();img.src='fondo-2027.jpg';
  return{move:move,wake:wake,paint:paint,set:function(o){Object.assign(opt,o);drawScene();paint();wake();}};
})();
