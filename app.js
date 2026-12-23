/* REGISTRO ARCHVIZ 2027 · versión móvil
   Los datos se leen y se guardan en data.js. */
var PREF='registro_archviz_2027_pref'+(LIVE?'_real':'');
var GOAL=30,DAY_GOAL=8;
var MONTHS=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
var db=null,pref={me:null,tint:.22,bg:'foto'};
var now0=new Date(),S={tab:'home',open:null,secs:{active:true},q:'',y:now0.getFullYear(),m:now0.getMonth(),day:null,scope:'me'};
function $(i){return document.getElementById(i);}

/* ── Datos ── */
function load(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
var busy=false,WHY={offline:'Sin conexión. No se ha guardado nada.',conflict:'Alguien lo ha cambiado mientras tanto. Revísalo y vuelve a intentarlo.',error:'No se ha podido guardar. Vuelve a intentarlo.'};
/* Guarda y, si sale bien, cierra la hoja y avisa. Si falla, la hoja sigue abierta con lo escrito. */
function submit(name,change,msg){
  if(busy){toast('Todavía se está guardando lo anterior');return Promise.resolve(false);}
  busy=true;var p=document.querySelector('.panel'),b=p&&p.querySelector('.go'),tx=b&&b.textContent,slow=setTimeout(function(){toast('Está tardando. No cierres la app.');},6000);
  if(b){b.disabled=true;b.textContent='Guardando';}
  return Data.commit(name,change).then(function(s){
    clearTimeout(slow);busy=false;var open=p&&p.isConnected;
    if(s==='ok'){if(open)closeSheet();if(msg)toast(typeof msg==='function'?msg():msg);return true;}
    if(open){b.disabled=false;b.textContent=tx;err(WHY[s]);}else toast(WHY[s]);return false;
  });
}
function find(l,id){return l.find(function(x){return x.id===id;});}
/* Categoría de proyectos, con el mismo criterio que la app anterior. */
function PC(){return db.categories.find(function(c){return c.id==='c1'||c.name==='Proyectos';})||{id:'c1',subs:[]};}
function savePref(){store(PREF,pref);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';';});}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function hm(i){return new Date(i).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});}
function showDate(s){return s.split('-').reverse().join('/');}
/* Minutos con signo de un registro; si sigue abierto, cuenta hasta ahora. */
function mins(r){var t=(new Date(r.endTime||Date.now())-new Date(r.startTime))/60000;return r.negative?-t:t;}
function total(l){return Math.max(0,l.reduce(function(a,r){return a+mins(r);},0));}
function fmt(m){m=Math.round(m);var h=Math.floor(m/60),x=m%60;return x?(h?h+'h ':'')+x+'min':h+'h';}
function emp(id){return db.employees.find(function(e){return e.id===id;});}
function me(){var e=emp(pref.me);return e&&!e.archived?e:null;}
function team(){return db.employees.filter(function(e){return!e.archived;});}
function active(id){return db.records.find(function(r){return r.employeeId===id&&!r.endTime;});}
function label(r,sep){var c=cat(r.categoryId),s=c&&find(c.subs,r.subId),sn=s?s.name:r.subName,p=[c?c.name:r.categoryName];if(sn&&sn!==p[0])p.push(sn);if(r.task&&r.task!==r.subName)p.push(r.task);if(r.categoryId===PC().id&&p.length>1)p.shift();return p.join(sep||' - ');}
function week(id){var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);var e=new Date(d);e.setDate(d.getDate()+7);
  return db.records.filter(function(r){var t=new Date(r.startTime);return r.employeeId===id&&t>=d&&t<e;});}
function who(r){return(emp(r.employeeId)||{name:r.employeeName||''}).name;}
function onDay(k){return db.records.filter(function(r){return iso(new Date(r.startTime))===k&&(S.scope==='team'||r.employeeId===pref.me);});}
function status(id){return(db.projectMeta[id]||{}).status||'active';}
function cat(id){return db.categories.find(function(c){return c.id===id;});}
function initials(n){return n.trim().split(/\s+/).map(function(x){return x[0];}).join('').slice(0,2).toUpperCase();}
function avatar(e,tag){var ph=e.photo&&/^(data:image\/|avatar-ejemplo)/.test(e.photo)?' style="background-image:url(\''+esc(e.photo)+'\')"':'';
  return'<'+(tag||'span')+' class="av'+(active(e.id)?' on':'')+'"'+ph+(tag==='button'?' onclick="profileSheet()" aria-label="Tu perfil: '+esc(e.name)+'"':' aria-hidden="true"')+'>'+(ph?'':esc(initials(e.name)))+'</'+(tag||'span')+'>';}

/* ── Iconos ── */
var I={
  home:'<svg viewBox="0 0 28 28" fill="currentColor"><path d="M14 3.2 2.9 13c-.7.6-.3 1.7.6 1.7H6v8.1c0 .9.7 1.6 1.6 1.6h3.7v-6.2c0-.5.4-.9.9-.9h3.6c.5 0 .9.4.9.9v6.2h3.7c.9 0 1.6-.7 1.6-1.6v-8.1h2.5c.9 0 1.3-1.1.6-1.7z"/></svg>',
  projects:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="m4.5 23.5 1.4-5.6L19.2 4.6a2 2 0 0 1 2.8 0l1.4 1.4a2 2 0 0 1 0 2.8L10.1 22.1zM16.4 7.4l4.2 4.2M9 19l8.6-8.6"/></svg>',
  calendar:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3.8" y="4.2" width="20.4" height="20" rx="4.6"/><path d="M4 10.2h20"/><path stroke-width="3" stroke-dasharray="3 2.4" d="M8.300 15h13M8.300 19.700h9"/></svg>',
  config:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor"><circle cx="14" cy="14" r="6.4" stroke-width="5"/><circle cx="14" cy="14" r="10" stroke-width="4" stroke-dasharray="4.4 3.454" stroke-dashoffset="2.2"/></svg>',
  go:'<svg viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m1.500 1.500 6 6-6 6"/></svg>',
  back:'<svg viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m10 1.500-6 6 6 6"/></svg>',
  x:'<svg viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m2 2 11 11M13 2 2 13"/></svg>',
  find:'<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6.800"/><path d="m14.200 14.200 6 6"/></svg>'
};
var TABS=[['home','Home'],['projects','Projects'],['calendar','Calendar'],['config','Config']];

/* ── Pantallas ── */
function render(anim){
  if(!db)return;
  if(!anim&&S.tab==='projects'&&document.activeElement===$('q')&&me()){$('plist').innerHTML=plist();Glass.paint();Glass.wake();return;} // no cortar la búsqueda
  var u=me();$('login').hidden=!!u;$('view').hidden=$('nav').hidden=$('head').hidden=!u;
  if(!u){login();Glass.paint();Glass.wake();return;}
  var d=new Date();
  $('head').innerHTML='<div class="date" aria-label="'+d.toLocaleDateString('es-ES')+'"><b>'+d.getDate()+'/'+(d.getMonth()+1)+'</b><svg viewBox="0 0 46 11" aria-hidden="true"><text x="0" y="10" textLength="46" lengthAdjust="spacingAndGlyphs" fill="#fff" font-size="13" font-weight="100">'+d.getFullYear()+'</text></svg></div><div class="brand">Archviz Mallorca'+(LIVE?(Data.isOnline()?'':'<small>Sin conexión</small>'):'<small>Prueba, horas inventadas</small>')+'</div>'+avatar(u,'button');
  var v=$('view'),y=v.scrollTop;
  v.innerHTML='<div class="'+(anim?'in':'')+' '+S.tab+'">'+({home:home,projects:projects,calendar:calendar,config:config})[S.tab]()+'</div>';
  v.scrollTop=anim?0:y;slide();
  Array.prototype.forEach.call($('nav').querySelectorAll('button'),function(b,i){if(TABS[i][0]===S.tab){b.setAttribute('aria-current','page');$('blob').style.setProperty('--i',i);}else b.removeAttribute('aria-current');});
  Glass.paint();Glass.wake();
}
function go(t){if(t===S.tab){if(t==='calendar')today();$('view').scrollTo({top:0,behavior:'smooth'});return;}S.tab=t;render(true);}

function gate(title,text,retry){$('login').hidden=false;$('view').hidden=$('nav').hidden=$('head').hidden=true;
  $('login').innerHTML='<h1>'+esc(title)+'</h1><p>'+esc(text)+'</p>'+(retry?'<button class="glass" style="justify-content:center" onclick="location.reload()">Reintentar</button>':'');Glass.paint();Glass.wake();}
function login(){
  $('login').innerHTML='<h1>¿Quién eres?</h1><p>Elige tu usuario. Este móvil lo recordará.</p>'+team().map(function(e){return'<button class="glass" onclick="enter('+e.id+')">'+avatar(e)+'<span>'+esc(e.name)+'</span></button>';}).join('');
}
function enter(id){pref.me=id;savePref();S.tab='home';S.day=null;S.open=null;S.scope='me';render(true);}

/* Color de la barra: pasa poco a poco de rojo a naranja, ámbar y verde según las horas. */
function barColor(p){
  var s=[[0,255,107,107],[35,255,142,66],[65,232,174,16],[100,63,174,82]],i=1;while(i<3&&p>s[i][0])i++;
  var a=s[i-1],b=s[i],k=Math.max(0,Math.min(1,(p-a[0])/(b[0]-a[0])));
  return'rgb('+[1,2,3].map(function(n){return Math.round(a[n]+(b[n]-a[n])*k);}).join()+')';
}

function home(){
  var u=me(),a=active(u.id),w=week(u.id),o=total(w.filter(function(r){return!r.overtime;})),x=total(w.filter(function(r){return r.overtime;})),pc=Math.min(100,o/GOAL/.6);
  return'<section class="team"><h2>Equipo</h2><ul>'+(team().filter(function(e){return e.id!==u.id;}).map(function(e){var r=active(e.id);
      return'<li><i class="dot'+(r?' on':'')+'"></i><span><b>'+esc(e.name)+':</b> '+(r?esc(label(r)):'Offline')+'</span></li>';}).join('')||'<li>No hay más personas en el equipo.</li>')+'</ul></section>'
    +'<section class="glass me"><h1>'+esc(u.name)+'</h1><div class="act">'+(a?esc(label(a,'-')):'Sin tarea en marcha')+'</div><div class="since">'+(a?'Desde las '+hm(a.startTime)+(mins(a)>=1?', '+fmt(mins(a)):''):'Registra tu entrada para empezar')+'</div>'
    +'<div class="goal"><span>'+fmt(o)+' de '+GOAL+'h</span>'+(x?'<span>+ '+fmt(x)+' extras</span>':'')+'</div><div class="bar" role="progressbar" aria-label="Horas de esta semana" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(pc)+'"><i style="width:'+pc+'%;background:'+barColor(pc)+'"></i></div></section>'
    +'<div class="two"><button class="glass" onclick="'+(a?'clockOut()':'clockIn()')+'">Registrar '+(a?'Salida':'Entrada')+'</button><button class="glass" onclick="adjust()">Ajustar Horas</button></div>';
}

function projects(){
  return'<label class="glass search">'+I.find+'<input id="q" type="search" placeholder="Buscar proyecto" aria-label="Buscar proyecto" autocomplete="off" value="'+esc(S.q)+'" oninput="S.q=this.value;$(\'plist\').innerHTML=plist();Glass.paint();Glass.wake()"/></label><div id="plist">'+plist()+'</div>';
}
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function plist(){
  var q=norm(S.q.trim()),pr=PC().subs,hit=function(s){return!q||norm(s.name).indexOf(q)>=0;};
  var by=function(k){return pr.filter(function(s){return status(s.id)===k&&hit(s);});};
  var rest=[];db.categories.forEach(function(c){if(c.id!==PC().id)c.subs.forEach(function(s){if(hit(s))rest.push(Object.assign({cat:c.name},s));});});
  var out=[['active','Proyectos en Marcha',by('active')],['standby','En Stand by',by('standby')],['done','Terminados',by('done')],['rest','Empresa y reuniones',rest]].map(function(g){
    if(!g[2].length)return'';var op=!!q||!!S.secs[g[0]];
    return'<button class="sec" aria-expanded="'+op+'" onclick="S.secs[\''+g[0]+'\']=!S.secs[\''+g[0]+'\'];render()"><span>'+g[1]+'</span><span>'+g[2].length+I.go+'</span></button>'+(op?g[2].map(card).join(''):'');
  }).join('');
  return out||'<p class="empty">Ningún proyecto coincide con «'+esc(S.q)+'».</p>';
}
function card(s){
  var rs=db.records.filter(function(r){return r.subId===s.id;}),op=S.open===s.id,st=s.cat?'':status(s.id),t={};
  s.tasks.forEach(function(k){t[k]=[];});rs.forEach(function(r){(t[r.task]=t[r.task]||[]).push(r);});
  var fo=db.clientFolders.find(function(f){return f.id===(db.projectMeta[s.id]||{}).folderId;});
  return'<div class="glass pj'+(op?' open':'')+'" id="pj-'+esc(s.id)+'"><button aria-expanded="'+op+'" onclick="toggle(\''+esc(s.id)+'\')"><i class="dot '+st+'"></i><span>'+esc(s.cat?s.cat+' '+s.name:s.name)+'</span><b>'+fmt(total(rs))+'</b></button><div class="fold"><div><ul class="tasks">'
    +Object.keys(t).map(function(k){return'<li><span>'+esc(k)+'</span><span>'+fmt(total(t[k]))+'</span></li>';}).join('')+(fo?'<li><span>Cliente</span><span>'+esc(fo.name)+'</span></li>':'')+'</ul><div class="acts">'
    +(s.cat?'':[['active','Poner en marcha'],['standby','Pasar a Stand by'],['done','Marcar terminado']].filter(function(a){return a[0]!==st;}).map(function(a){return'<button class="chip" onclick="setStatus(\''+esc(s.id)+'\',\''+a[0]+'\')">'+a[1]+'</button>';}).join(''))+'</div></div></div></div>';
}
function toggle(id){ // sin redibujar, para que se vea la animación
  var old=S.open;S.open=old===id?null:id;
  [old,id].forEach(function(k){var e=k&&$('pj-'+k);if(e){var o=S.open===k;e.classList.toggle('open',o);e.firstElementChild.tagName==='CANVAS'?e.children[1].setAttribute('aria-expanded',o):e.children[0].setAttribute('aria-expanded',o);}});
  Glass.move(460);Glass.wake(900);
}
function setStatus(id,st){submit('projectMeta',function(m){m[id]=Object.assign({folderId:null},m[id],{status:st});return m;},{active:'Proyecto en marcha',standby:'Proyecto en Stand by',done:'Proyecto terminado'}[st]).then(function(ok){if(ok){S.open=null;render();}});}
/* Siglas y horas de cada persona en el día elegido. No depende de «Mis horas / Equipo».
   El anillo se llena sobre DAY_GOAL; azul = de vacaciones. */
function people(k){
  var C=2*Math.PI*23.5,l=db.employees.map(function(e){return{e:e,m:total(db.records.filter(function(r){return r.employeeId===e.id&&iso(new Date(r.startTime))===k;})),v:db.vacations.some(function(v){return v.employeeId===e.id&&k>=v.from&&k<=v.to;})};})
    .filter(function(x){return!x.e.archived||x.m>0;});
  return'<section class="glass ppl" aria-label="Horas de cada persona"><p>'+new Date(k+'T12:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})+'</p><ul style="--n:'+Math.min(4,l.length)+'">'+l.map(function(x){
    var p=x.m?Math.min(1,x.m/(DAY_GOAL*60)):0,vac=x.v&&!x.m;
    return'<li><span class="ring" aria-hidden="true"><svg viewBox="0 0 52 52" fill="none" stroke-width="3.5" stroke-linecap="round"><circle cx="26" cy="26" r="23.5" stroke="'+(vac?'#79b8f7':'rgba(255,255,255,.2)')+'"/>'+(p?'<circle cx="26" cy="26" r="23.5" stroke="#8fdc93" stroke-dasharray="'+(C*p).toFixed(1)+' '+C.toFixed(1)+'"/>':'')+'</svg><b>'+esc(initials(x.e.name))+'</b></span><span class="sr">'+esc(x.e.name)+'</span><span'+(x.m?'':' class="no"')+'>'+(vac?'Vacac.':fmt(x.m))+'</span></li>';}).join('')+'</ul></section>';
}
function vacs(k){return db.vacations.filter(function(v){return k>=v.from&&k<=v.to&&(S.scope==='team'||v.employeeId===pref.me);});}
function calendar(){
  var t=iso(new Date());if(!S.day)S.day=t;
  var first=(new Date(S.y,S.m,1).getDay()+6)%7,n=new Date(S.y,S.m+1,0).getDate(),c='',sum=0,goal=DAY_GOAL*60*(S.scope==='team'?Math.max(1,team().length):1);
  for(var i=1;i<=n;i++){
    var k=iso(new Date(S.y,S.m,i)),h=total(onDay(k)),v=vacs(k).length,w=(first+i-1)%7;sum+=h;
    c+='<button class="d'+(w>4?' we':'')+(k===t?' now':'')+(k===S.day?' sel':'')+(v?' vac':'')+'"'+(i===1?' style="grid-column:'+(first+1)+'"':'')+' onclick="S.day=\''+k+'\';render()" aria-label="'+i+' de '+MONTHS[S.m]+', '+fmt(h)+(v?', vacaciones':'')+(db.notes[k]?', con nota':'')+'"><span>'+i+'</span>'+(h?'<i style="--w:'+Math.min(100,h/goal*100).toFixed(0)+'%"></i>':'')+(db.notes[k]?'<em></em>':'')+'</button>';
  }
  var pm=MONTHS[(S.m+11)%12],nm=MONTHS[(S.m+1)%12],rs=onDay(S.day).sort(function(a,b){return a.startTime<b.startTime?-1:1;}),dt=new Date(S.day+'T12:00'),note=db.notes[S.day];
  return'<div class="months"><button onclick="month(-1)" aria-label="Mes anterior">'+pm+'</button><h1>'+MONTHS[S.m]+' '+S.y+'</h1><button onclick="month(1)" aria-label="Mes siguiente">'+nm+'</button></div>'
   +'<section class="glass cal" id="cal"><div class="g7">'+['L','M','X','J','V','S','D'].map(function(x){return'<div class="dow">'+x+'</div>';}).join('')+c+'</div><div class="key"><span><i style="background:var(--green);width:16px;height:3px"></i>Horas</span><span><i style="background:#79b8f7"></i>Vacaciones</span><span><i style="background:#ffd166"></i>Nota</span></div></section>'
   +people(S.day)
   +'<div class="calbar"><div class="glass seg" data-k="scope">'+seg([['me','Mis horas'],['team','Equipo']],S.scope,'S.scope=')+'</div>'+(S.day===t?'':'<button class="glass hoy" onclick="today()" aria-label="Volver a hoy">Hoy</button>')+'</div>'
   +'<section class="glass day"><h2><span>'+dt.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})+'</span><span>'+fmt(total(rs))+'</span></h2><div>'
   +vacs(S.day).map(function(v){return'<button class="row" onclick="delVac('+v.id+')"><div>Vacaciones<small>'+esc(who(v))+'</small></div>'+I.go+'</button>';}).join('')
   +rs.map(function(r){var by=S.scope==='team'?esc(who(r))+', ':'';
      var inner='<div>'+esc(label(r))+'<small>'+by+(r.endTime?hm(r.startTime)+' a '+hm(r.endTime):'en marcha desde las '+hm(r.startTime))+(r.overtime?', horas extras':'')+'</small></div><b>'+(r.negative?'-':'')+fmt(Math.abs(mins(r)))+'</b>';
      return'<button class="row" onclick="editRec('+r.id+')">'+inner+I.go+'</button>';}).join('')
   +(note?'<button class="row" onclick="editNote()"><div>'+esc(note)+'<small>Nota del día</small></div>'+I.go+'</button>':'')+(!rs.length&&!note&&!vacs(S.day).length?'<p class="row" style="color:var(--soft)">Sin registros este día.</p>':'')+'</div>'
   +(note?'':'<button class="chip" style="margin-top:12px" onclick="editNote()">Añadir nota</button>')+'</section>'
   +'<p class="empty" style="text-align:center;color:#fff;text-shadow:0 1px 6px #000">Total de '+MONTHS[S.m].toLowerCase()+': '+fmt(sum)+'</p>';
}
function today(){var d=new Date();S.y=d.getFullYear();S.m=d.getMonth();S.day=iso(d);render();}
function month(n){var d=new Date(S.y,S.m+n,1);S.y=d.getFullYear();S.m=d.getMonth();var t=new Date();S.day=(t.getFullYear()===S.y&&t.getMonth()===S.m)?iso(t):iso(d);render();}
function seg(o,v,js){return o.map(function(x){return'<button aria-pressed="'+(x[0]===v)+'" onclick="'+js+'\''+x[0]+'\';render()">'+x[1]+'</button>';}).join('');}

/* Marcador deslizante de los selectores: parte de la posición anterior y va a la nueva. */
var SEG={};
function slide(){document.querySelectorAll('.seg').forEach(function(s){
  var k=s.dataset.k,b=s.querySelectorAll('button'),i=Array.prototype.findIndex.call(b,function(x){return x.getAttribute('aria-pressed')==='true';}),m=document.createElement('i'),from=SEG[k]===undefined?i:SEG[k];
  if(s.querySelector('.mk'))return;
  m.className='mk';m.style.setProperty('--n',b.length);m.style.setProperty('--i',from);s.insertBefore(m,b[0]);SEG[k]=i;
  if(from!==i){m.getBoundingClientRect();m.style.setProperty('--i',i);}
});}

function config(){
  var u=me(),row=function(t,s,js){return'<button class="row" onclick="'+js+'"><div>'+esc(t)+(s?'<small>'+esc(s)+'</small>':'')+'</div>'+I.go+'</button>';};
  var ST={active:'En marcha',standby:'Stand by',done:'Terminado'};
  return'<section class="glass card"><button class="row" onclick="profileSheet()">'+avatar(u)+'<div><b style="font-weight:500;font-size:19px">'+esc(u.name)+'</b><small>Tu perfil</small></div>'+I.go+'</button></section>'
   +'<section class="glass card"><h2>Cristal</h2><input type="range" min="0" max="100" value="'+Math.round(pref.tint*100)+'" aria-label="Transparencia del cristal" oninput="pref.tint=this.value/100;Glass.set({tint:pref.tint})" onchange="savePref()"/><div class="ends"><span>Más transparente</span><span>Más tintado</span></div><h2>Fondo</h2><div class="seg flat" data-k="bg">'+seg([['foto','Fotografía'],['oscuro','Oscuro']],pref.bg,'setBg(this);pref.bg=')+'</div></section>'
   +'<section class="glass card"><h2>Proyectos</h2>'+PC().subs.map(function(s){return row(s.name,ST[status(s.id)],'editProj(\''+esc(s.id)+'\')');}).join('')+'<button class="chip" style="margin:12px 0" onclick="editProj()">Añadir proyecto</button></section>'
   +'<section class="glass card"><h2>Equipo</h2>'+team().map(function(e){return row(e.name,e.role,'editEmp('+e.id+')');}).join('')+db.employees.filter(function(e){return e.archived;}).map(function(e){return row(e.name,'Archivado. Pulsa para reactivar','revive('+e.id+')');}).join('')+'<button class="chip" style="margin:12px 0" onclick="editEmp()">Añadir usuario</button></section>'
   +'<section class="glass card"><h2>Tus vacaciones</h2>'+(db.vacations.filter(function(v){return v.employeeId===u.id;}).map(function(v){return row(showDate(v.from)+' a '+showDate(v.to),'','delVac('+v.id+')');}).join('')||'<p class="row" style="color:var(--soft)">No tienes vacaciones registradas.</p>')+'<button class="chip" style="margin:12px 0" onclick="adjust(\'vac\')">Añadir vacaciones</button></section>'
   +(LIVE?'<section class="glass card"><h2>Datos</h2><p style="color:var(--soft);padding:8px 0 12px">Todo se guarda en la base de datos del estudio, la misma que usa la app anterior. Los PDF y el CSV se sacan de momento desde allí.</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px"><button class="chip" onclick="backup()">Descargar copia de seguridad</button><a class="chip" href="app-anterior/index.html" style="display:inline-flex;align-items:center;color:inherit;text-decoration:none">Abrir la app anterior</a></div></section>'
    :'<section class="glass card"><h2>Versión de prueba</h2><p style="color:var(--soft);padding:8px 0 12px">Las horas son inventadas y lo que cambies solo se guarda en este dispositivo.</p><button class="chip" style="margin-bottom:12px" onclick="resetDemo()">Reiniciar datos</button></section>');
}
var bgT;function setBg(){setTimeout(savePref,0);clearTimeout(bgT);bgT=setTimeout(applyBg,900);}
function applyBg(){clearTimeout(bgT);Glass.set({bg:pref.bg});}
document.addEventListener('transitionend',function(e){if(e.target.className==='mk'&&e.target.parentNode.dataset.k==='bg')applyBg();});

/* ── Hojas ── */
var lastFocus=null;
function sheet(title,body,back){
  var s=$('sheet'),was=!s.hidden;if(!was)lastFocus=document.activeElement;
  s.hidden=false;$('app').inert=true;
  s.innerHTML='<div class="dim" onclick="closeSheet()"'+(was?' style="animation:none"':'')+'></div><div class="panel" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"'+(was?' style="animation:none"':'')+'><div class="ph">'+(back?'<button class="rb" aria-label="Atrás" id="bk">'+I.back+'</button>':'')+'<h2 tabindex="-1" id="st" style="outline:0">'+esc(title)+'</h2><button class="rb" aria-label="Cerrar" onclick="closeSheet()">'+I.x+'</button></div>'+body+'</div>';
  slide();if(back)$('bk').onclick=back;$('st').focus();
}
function closeSheet(){$('sheet').hidden=true;$('sheet').innerHTML='';$('app').inert=false;if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true});}
function err(t){var e=$('err');if(!e){e=document.createElement('p');e.id='err';e.className='err';e.setAttribute('role','alert');var g=document.querySelector('.panel .go');g.parentNode.insertBefore(e,g);}e.textContent=t;}
function ask(t,msg,yes,fn){sheet(t,'<p>'+esc(msg)+'</p><button class="go" id="yes">'+esc(yes)+'</button><button class="go sec2" onclick="closeSheet()">Cancelar</button>');$('yes').onclick=function(){closeSheet();fn();};}
var tt;function toast(m){var t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('show');},2600);}

/* Elegir categoría, después proyecto y después tarea. cb recibe los tres. */
function pick(cb,back){
  function list(title,items,on,bk){sheet(title,items.map(function(x,i){return'<button class="row" data-i="'+i+'"><div>'+esc(x)+'</div>'+I.go+'</button>';}).join('')||'<p>No hay nada que elegir aquí. Añádelo en Config.</p>',bk);
    document.querySelectorAll('.panel [data-i]').forEach(function(b){b.onclick=function(){on(+b.dataset.i);};});}
  (function one(){list('¿Qué vas a hacer?',db.categories.map(function(c){return c.name;}),function(i){var c=db.categories[i],ss=c.subs.filter(function(s){return c.id!==PC().id||status(s.id)==='active';});
    (function two(){list(c.name,ss.map(function(s){return s.name;}),function(j){var s=ss[j];if(!s.tasks.length)return cb(c,s,'');list(s.name,s.tasks,function(k){cb(c,s,s.tasks[k]);},two);},one);})();},back);})();
}
function rec(id,c,s,t,a,b,x){var u=emp(id);return Object.assign({id:Date.now(),employeeId:u.id,employeeName:u.name,categoryId:c.id,categoryName:c.name,categoryIcon:c.icon||'',subId:s.id,subName:s.name,task:t,startTime:a.toISOString(),endTime:b?b.toISOString():null},x||{});}
function clockIn(){pick(function(c,s,t){var n=rec(pref.me,c,s,t,new Date(),null);closeSheet();
  submit('records',function(l){if(l.some(function(r){return r.employeeId===n.employeeId&&!r.endTime;}))return;l.push(n);return l;},'Entrada registrada');});}
function clockOut(){var r=active(pref.me);if(!r)return;var end=new Date().toISOString();
  submit('records',function(l){var x=find(l,r.id);if(!x||x.endTime)return;x.endTime=end;return l;},'Salida registrada: '+fmt((new Date(end)-new Date(r.startTime))/60000));}
/* Ajustar horas: añadir, quitar, extras y vacaciones */
var F=null;
function adjust(mode){delete SEG.adj;F={mode:mode||'add',who:pref.me,date:iso(new Date()),time:'09:00',h:1,m:0,act:null,rec:'',from:iso(new Date()),to:iso(new Date())};adjForm();}
function dur(){var o='';for(var i=0;i<=12;i++)o+='<option value="'+i+'"'+(F.h===i?' selected':'')+'>'+i+' h</option>';
  return'<div class="duo"><label class="f">Horas<select onchange="F.h=+this.value">'+o+'</select></label><label class="f">Minutos<select onchange="F.m=+this.value">'+[0,5,10,15,20,25,30,35,40,45,50,55].map(function(x){return'<option value="'+x+'"'+(F.m===x?' selected':'')+'>'+x+' min</option>';}).join('')+'</select></label></div>';}
function mine(){return db.records.filter(function(r){return r.employeeId===F.who&&r.endTime&&!r.negative;}).sort(function(a,b){return a.startTime<b.startTime?1:-1;}).slice(0,40);}
function adjForm(){
  var m=F.mode,b='<div class="seg flat" data-k="adj">'+[['add','Añadir'],['sub','Quitar'],['ot','Extras'],['vac','Vacac.']].map(function(x){return'<button aria-pressed="'+(x[0]===m)+'"'+(x[0]==='vac'?' aria-label="Vacaciones"':'')+' onclick="F.mode=\''+x[0]+'\';adjForm()">'+x[1]+'</button>';}).join('')+'</div>';
  if(team().length>1)b+='<label class="f">Persona<select onchange="F.who=+this.value;F.rec=\'\';adjForm()">'+team().map(function(e){return'<option value="'+e.id+'"'+(e.id===F.who?' selected':'')+'>'+esc(e.name)+'</option>';}).join('')+'</select></label>';
  if(m==='add'||m==='ot')b+='<div class="f" style="margin-top:14px;font-size:15px;color:var(--soft)">Tarea<button class="pickbtn" onclick="pick(function(c,s,t){F.act=[c,s,t];adjForm();},adjForm)">'+(F.act?esc([F.act[1].name,F.act[2]].filter(Boolean).join(' - ')):'Elegir tarea')+'</button></div><div class="duo"><label class="f">Día<input type="date" value="'+F.date+'" onchange="F.date=this.value"/></label><label class="f">Hora de inicio<input type="time" value="'+F.time+'" onchange="F.time=this.value"/></label></div>'+dur();
  if(m==='sub')b+='<label class="f">Registro<select onchange="F.rec=this.value"><option value="">Elegir registro</option>'+mine().map(function(r){return'<option value="'+r.id+'"'+(F.rec===String(r.id)?' selected':'')+'>'+showDate(iso(new Date(r.startTime))).slice(0,5)+', '+esc(label(r))+', '+fmt(mins(r))+'</option>';}).join('')+'</select></label>'+dur();
  if(m==='vac')b+='<div class="duo"><label class="f">Desde<input type="date" value="'+F.from+'" onchange="F.from=this.value"/></label><label class="f">Hasta<input type="date" value="'+F.to+'" onchange="F.to=this.value"/></label></div>';
  sheet('Ajustar horas',b+'<button class="go" onclick="adjSave()">'+{add:'Añadir horas',sub:'Quitar horas',ot:'Añadir horas extras',vac:'Añadir vacaciones'}[m]+'</button>');
}
function adjSave(){
  var m=F.mode,n=F.h*60+F.m,w=F.who;
  if(m==='vac'){
    if(!F.from||!F.to||F.from>F.to)return err('La fecha de fin tiene que ser igual o posterior a la de inicio.');
    if(db.vacations.some(function(v){return v.employeeId===w&&v.from<=F.to&&v.to>=F.from;}))return err('Ya hay vacaciones registradas en esas fechas.');
    var v={id:Date.now(),employeeId:w,employeeName:emp(w).name,from:F.from,to:F.to};
    return submit('vacations',function(l){l.push(v);return l;},'Vacaciones añadidas');
  }
  if(!n)return err('Indica cuánto tiempo.');
  if(m==='sub'){
    var r=db.records.find(function(x){return String(x.id)===F.rec;});if(!r)return err('Elige el registro al que quieres quitar horas.');
    if(n>=mins(r))return err('Ese registro solo tiene '+fmt(mins(r))+'. Para borrarlo entero, ábrelo desde Calendar.');
    return submit('records',function(l){var x=find(l,r.id);if(!x||x.endTime!==r.endTime||x.startTime!==r.startTime)return;x.endTime=new Date(new Date(x.endTime)-n*60000).toISOString();return l;},'Has quitado '+fmt(n));
  }
  if(!F.act)return err('Elige una tarea.');var a=new Date(F.date+'T'+F.time);if(isNaN(a))return err('Revisa el día y la hora.');
  var x=rec(w,F.act[0],F.act[1],F.act[2],a,new Date(+a+n*60000),{manual:true,overtime:m==='ot',negative:false});
  submit('records',function(l){l.push(x);return l;},'Has añadido '+fmt(n)+(m==='ot'?' extras':''));
}
var E=null;
function editRec(id){var r=find(db.records,id);if(!r)return;E={r:Data.clone(r),act:null,day:iso(new Date(r.startTime)),a:hm(r.startTime),b:r.endTime?hm(r.endTime):''};recForm();}
function recForm(){
  var r=E.r,open=!r.endTime;
  sheet(open?'Registro sin cerrar':'Editar registro','<p>De '+esc(who(r))+'</p><div class="f" style="font-size:15px;color:var(--soft)">Tarea<button class="pickbtn" onclick="pick(function(c,s,t){E.act=[c,s,t];recForm();},recForm)">'+esc(E.act?[E.act[1].name,E.act[2]].filter(Boolean).join(' - '):label(r))+'</button></div><label class="f">Día<input type="date" value="'+E.day+'" onchange="E.day=this.value"/></label><div class="duo"><label class="f">Entrada<input type="time" value="'+E.a+'" onchange="E.a=this.value"/></label><label class="f">Salida<input type="time" value="'+E.b+'" onchange="E.b=this.value"/></label></div>'+(open?'<p style="margin-top:10px">Deja la salida vacía si todavía está trabajando.</p>':'')+'<button class="go" onclick="recSave()">Guardar cambios</button><button class="go bad" onclick="recDel()">Eliminar registro</button>');
}
function recSave(){
  var r=E.r,s=new Date(E.day+'T'+E.a),e=E.b?new Date(E.day+'T'+E.b):null,same=E.day===iso(new Date(r.startTime));
  if(isNaN(s)||(e&&isNaN(e)))return err('Revisa el día y las horas.');
  if(!e&&r.endTime)return err('Indica la hora de salida.');
  if(same&&E.a===hm(r.startTime))s=new Date(r.startTime); // sin cambios: se conservan los segundos
  if(e){if(same&&r.endTime&&E.b===hm(r.endTime))e=new Date(r.endTime);
    if(e<=s){e.setDate(e.getDate()+1);if(e-s>16*3600000)return err('La salida tiene que ser posterior a la entrada.');}}
  var act=E.act;
  submit('records',function(l){var x=find(l,r.id);if(!x||x.startTime!==r.startTime||(x.endTime||null)!==(r.endTime||null))return;
    x.startTime=s.toISOString();x.endTime=e?e.toISOString():null;x.manual=true;
    if(act){x.categoryId=act[0].id;x.categoryName=act[0].name;x.categoryIcon=act[0].icon||'';x.subId=act[1].id;x.subName=act[1].name;x.task=act[2];}
    return l;},'Registro actualizado');
}
function recDel(){var r=E.r;ask('¿Eliminar este registro?',who(r)+'\n'+label(r)+', '+fmt(Math.abs(mins(r))),'Eliminar',function(){submit('records',function(l){return find(l,r.id)?l.filter(function(x){return x.id!==r.id;}):undefined;},'Registro eliminado');});}
function editNote(){var k=S.day,was=db.notes[k]||'';sheet('Nota del '+showDate(k),'<label class="f">La ve todo el equipo<textarea id="nt" rows="4">'+esc(was)+'</textarea></label><button class="go" id="ok">Guardar nota</button>');
  $('ok').onclick=function(){var v=$('nt').value.trim();submit('notes',function(n){if((n[k]||'')!==was)return;if(v)n[k]=v;else delete n[k];return n;},'Nota guardada');};}
function delVac(id){var v=find(db.vacations,id);ask('¿Eliminar estas vacaciones?',who(v)+'\n'+showDate(v.from)+' a '+showDate(v.to),'Eliminar',function(){submit('vacations',function(l){return l.filter(function(x){return x.id!==id;});},'Vacaciones eliminadas');});}
function editProj(id){
  var pc=PC(),s=id?find(pc.subs,id):null,base=s||{name:'',tasks:(pc.subs[0]||{tasks:[]}).tasks};
  sheet(s?'Editar proyecto':'Nuevo proyecto','<label class="f">Nombre<input id="pn" value="'+esc(base.name)+'"/></label><label class="f">Tareas, una por línea<textarea id="pt" rows="7">'+esc(base.tasks.join('\n'))+'</textarea></label><button class="go" id="ok">Guardar</button>');
  $('ok').onclick=function(){var n=$('pn').value.trim(),t=$('pt').value.split('\n').map(function(x){return x.trim();}).filter(function(x,i,a){return x&&a.indexOf(x)===i;}),nid='s'+Date.now();if(!n)return err('Escribe el nombre del proyecto.');
    submit('categories',function(l){var c=find(l,pc.id);if(!c)return;if(id){var x=find(c.subs,id);if(!x)return;x.name=n;x.tasks=t;}else c.subs.push({id:nid,name:n,tasks:t});return l;},'Proyecto guardado');};
}
function setEmp(id,change,msg){return submit('employees',function(l){var x=find(l,id);if(!x)return;change(x);return l;},msg);}
function editEmp(id){
  var e=id?emp(id):null;
  sheet(e?'Editar usuario':'Nuevo usuario','<label class="f">Nombre<input id="en" value="'+esc(e?e.name:'')+'"/></label><label class="f">Puesto (opcional)<input id="er" value="'+esc(e?e.role:'')+'"/></label><button class="go" id="ok">Guardar</button>'+(e&&e.id!==pref.me?'<button class="go bad" id="ar">Archivar usuario</button>':''));
  $('ok').onclick=function(){var n=$('en').value.trim(),p=$('er').value.trim(),nid=Date.now();if(!n)return err('Escribe el nombre.');
    if(e)setEmp(id,function(x){x.name=n;x.role=p;},'Usuario guardado');else submit('employees',function(l){l.push({id:nid,name:n,role:p});return l;},'Usuario guardado');};
  if($('ar'))$('ar').onclick=function(){if(active(id))return err('Tiene un registro en marcha. Ciérralo antes desde Calendar.');
    ask('¿Archivar a '+e.name+'?','Dejará de aparecer en el equipo, pero se conservan sus horas.','Archivar',function(){setEmp(id,function(x){x.archived=true;x.archivedAt=new Date().toISOString();},'Usuario archivado');});};
}
function revive(id){ask('¿Reactivar a '+emp(id).name+'?','Volverá a aparecer en el equipo con todas sus horas.','Reactivar',function(){setEmp(id,function(x){delete x.archived;delete x.archivedAt;},'Usuario reactivado');});}
function profileSheet(){
  var u=me();
  sheet(u.name,'<label class="go sec2" style="display:grid;place-items:center;cursor:pointer">Cambiar foto<input id="ph" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px"/></label>'+(u.photo?'<button class="go sec2" id="np">Quitar foto</button>':'')+'<button class="go sec2" id="sw">Cambiar de usuario</button>');
  $('sw').onclick=function(){closeSheet();pref.me=null;savePref();render();};
  if($('np'))$('np').onclick=function(){closeSheet();setEmp(u.id,function(x){delete x.photo;},'Foto quitada');};
  $('ph').onchange=function(){var f=this.files[0];if(!f)return;var im=new Image(),url=URL.createObjectURL(f);
    im.onload=function(){var c=document.createElement('canvas'),k=Math.min(im.naturalWidth,im.naturalHeight);c.width=c.height=160;c.getContext('2d').drawImage(im,(im.naturalWidth-k)/2,(im.naturalHeight-k)/2,k,k,0,0,160,160);URL.revokeObjectURL(url);var d=c.toDataURL('image/jpeg',.8);closeSheet();setEmp(u.id,function(x){x.photo=d;},'Foto actualizada');};
    im.onerror=function(){URL.revokeObjectURL(url);toast('No se ha podido abrir esa imagen');};im.src=url;};
}
function resetDemo(){ask('¿Reiniciar los datos?','Se perderá lo que hayas probado en este dispositivo.','Reiniciar',function(){S.day=null;Data.reset();toast('Datos reiniciados');});}
/* Mismo formato que la copia de la app anterior, así que se puede importar desde allí. */
function backup(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'fichaje-archviz-mallorca',version:1,exportedAt:new Date().toISOString(),data:db},null,2)],{type:'application/json'}));a.download='backup_fichaje_'+iso(new Date())+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},5000);}
/* ── Barra inferior: tocar o arrastrar el indicador ── */
(function(){
  var n=$('nav');
  n.innerHTML='<div id="blob"></div>'+TABS.map(function(t){return'<button data-t="'+t[0]+'">'+I[t[0]]+t[1]+'</button>';}).join('');
  var x0=null,drag=false,skip=false;
  function idx(x){var r=n.getBoundingClientRect();return Math.max(0,Math.min(3,(x-r.left-6)/((r.width-12)/4)-.5));}
  n.addEventListener('pointerdown',function(e){x0=e.clientX;drag=false;skip=false;});
  n.addEventListener('pointermove',function(e){if(x0===null)return;if(!drag&&Math.abs(e.clientX-x0)>8){drag=true;n.setPointerCapture(e.pointerId);n.classList.add('drag');}if(drag)$('blob').style.setProperty('--i',idx(e.clientX));});
  function end(e){if(x0===null)return;x0=null;if(!drag)return;drag=false;skip=true;setTimeout(function(){skip=false;},50);n.classList.remove('drag');var i=e.type==='pointerup'?Math.round(idx(e.clientX)):-1;if(i>=0&&TABS[i][0]!==S.tab)go(TABS[i][0]);else render();}
  n.addEventListener('pointerup',end);n.addEventListener('pointercancel',end);
  n.addEventListener('click',function(e){var b=e.target.closest('button');if(b&&!skip)go(b.dataset.t);});
})();
/* Deslizar el calendario cambia de mes */
(function(){var s=null;
  $('view').addEventListener('pointerdown',function(e){s=e.target.closest('#cal')?[e.clientX,e.clientY]:null;});
  $('view').addEventListener('pointerup',function(e){if(!s)return;var dx=e.clientX-s[0],dy=e.clientY-s[1];s=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){addEventListener('click',function(c){c.stopPropagation();},{capture:true,once:true});setTimeout(function(){month(dx<0?1:-1);},0);}});
})();
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('sheet').hidden)closeSheet();});
setInterval(function(){if(db&&S.tab==='home'&&me()&&$('sheet').hidden&&!document.hidden)render();},30000);

pref=Object.assign(pref,load(PREF)||{});
if(matchMedia('(prefers-reduced-transparency: reduce)').matches)pref.tint=1;
Glass.set({tint:pref.tint,bg:pref.bg});
if(LIVE)gate('Conectando','Cargando los datos del estudio.');
var first=true;Data.start(function(){render(first);first=false;},function(m){db=null;$('sheet').hidden||closeSheet();gate('Sin conexión',m,true);});
document.fonts.ready.then(function(){Glass.wake();});
