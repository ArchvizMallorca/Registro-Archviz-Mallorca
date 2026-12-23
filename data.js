/* DATOS
   Con conexion.js cargado (window.FIREBASE_CONFIG) lee y escribe en Firebase, en el mismo nodo
   'fichajeapp' que la app anterior. Sin él, funciona con datos de ejemplo en este navegador.

   Data.commit(lista, fn) es la única forma de escribir: fn recibe el valor MÁS RECIENTE de esa
   lista en el servidor, lo modifica y lo devuelve (undefined = cancelar). Así dos personas que
   guardan a la vez no se pisan. Nunca se escribe si no hay conexión ni si la base llega vacía. */
var LIVE=!!window.FIREBASE_CONFIG;
var Data=(function(){
  var KEY='registro_archviz_2027_movil',LISTS=['employees','categories','records','vacations','clientFolders'];
  var ref=null,online=!LIVE,got=false,on={change:function(){},fail:function(){}};
  function clone(o){return JSON.parse(JSON.stringify(o));}
  function arr(v){return(Array.isArray(v)?v:Object.keys(v||{}).map(function(k){return v[k];})).filter(function(x){return x!==null&&x!==undefined;});}
  function norm(n,v){
    if(LISTS.indexOf(n)<0)return v&&typeof v==='object'?clone(v):{};
    v=clone(arr(v));
    if(n==='categories')v.forEach(function(c){c.subs=arr(c.subs);c.subs.forEach(function(s){s.tasks=arr(s.tasks);});});
    return v;
  }
  function all(raw){var o={};LISTS.concat('notes','projectMeta','folderOpen').forEach(function(n){o[n]=norm(n,raw[n]);});return o;}
  function start(change,fail){
    on.change=change;on.fail=fail;
    if(!LIVE){var d=null;try{d=JSON.parse(localStorage.getItem(KEY));}catch(e){}db=all(d||demoData());change();return;}
    if(!window.firebase)return fail('No se ha podido cargar la conexión. Comprueba internet y vuelve a intentarlo.');
    setTimeout(function(){if(!got)fail('Está tardando demasiado en conectar. Comprueba internet y vuelve a intentarlo.');},15000);
    try{
      firebase.initializeApp(window.FIREBASE_CONFIG);
      firebase.auth().signInAnonymously().then(attach).catch(function(){fail('No se ha podido iniciar la sesión con la base de datos. Vuelve a intentarlo.');});
    }catch(e){fail('No se ha podido abrir la base de datos.');}
  }
  function attach(){
    var root=firebase.database();
    root.ref('.info/connected').on('value',function(s){online=s.val()===true;if(got)on.change();});
    ref=root.ref('fichajeapp');
    ref.on('value',function(s){
      var v=s.val();
      if(!v||!v.employees)return got||on.fail('La base de datos ha llegado vacía. No se ha guardado ni cambiado nada.');
      got=true;db=all(v);on.change();
    },function(){ref=null;got=false;db=null;on.fail('La base de datos ha denegado el acceso.');});
  }
  function commit(name,fn){
    if(!LIVE){
      var r=fn(norm(name,db[name]));if(r===undefined)return Promise.resolve('conflict');
      db[name]=r;try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){return Promise.resolve('error');}
      on.change();return Promise.resolve('ok');
    }
    if(!ref||!online)return Promise.resolve('offline');
    return new Promise(function(done){
      ref.child(name).transaction(function(cur){
        // null aquí puede significar "aún no lo tengo": se devuelve igual y el servidor reintenta con el valor real
        if(cur===null&&Object.keys(db[name]||{}).length)return cur;
        var r=fn(norm(name,cur));return r===undefined?undefined:clone(r);
      },function(err,ok){done(err?'error':ok?'ok':'conflict');},false);
    });
  }
  return{start:start,commit:commit,clone:clone,isOnline:function(){return online;},reset:function(){db=demoData();try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){}on.change();}};
})();
