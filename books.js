/* Zakładka „Książki”: spis, czytnik z zapamiętaniem miejsca, wyszukiwarka. Nowa książka = wpis w books/index.json + pliki books/<id>/<nr>.json, okładka, opcjonalnie audio/<nr>.m4a (pole d = długość w s, trzeci element w s = początek części w s) */
(function(){
'use strict';
var root=document.getElementById('books'),BOOKS=null,CACHE={},cur=null,timer=null,token=0;
var PL={'ą':'a','ć':'c','ę':'e','ł':'l','ń':'n','ó':'o','ś':'s','ź':'z','ż':'z','\u00a0':' '};
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function norm(s){return s.toLowerCase().replace(/[ąćęłńóśźż\u00a0]/g,function(c){return PL[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function get(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})}
function index(){return BOOKS?Promise.resolve(BOOKS):get('books/index.json?v=20270102').then(function(d){return BOOKS=d})}
function sec(id,n){var k=id+'/'+n;return CACHE[k]?Promise.resolve(CACHE[k]):get('books/'+k+'.json').then(function(d){return CACHE[k]=d.html})}
function book(id){return BOOKS.filter(function(b){return b.id===id})[0]}
function mark(id){try{return JSON.parse(ls('introibo-book-'+id)||'null')}catch(e){return null}}
function num(n,s){return s&&s.nr!=null?(s.nr?s.nr+'. ':''):n?n+'. ':''}
function lab(b,i){return num(i,b.sekcje[i])+b.sekcje[i].t}
// „Część trzecia, rozdział VIII” nad tytułem, gdy książka ma części
function part(b,i){for(var k=i;k>0;k--)if(b.sekcje[k].cz)return b.sekcje[k].cz[0];return ''}
function link(h,t,c){return '<a class="'+(c||'')+'" href="#k/'+h+'">'+t+'</a>'}
function fail(){root.innerHTML='<p class="empty">Nie udało się wczytać książki. Sprawdź połączenie z internetem i spróbuj ponownie.</p>'}
function resume(b){var m=mark(b.id);return m&&b.sekcje[m.n]?link(b.id+'/'+m.n+'/-','Czytaj dalej: '+esc(lab(b,m.n)),'btn bk-go'):''}
function cover(b){return '<img src="books/'+b.id+'/'+b.okladka+'" alt="" width="600" height="900">'}
function dur(s){return s?Math.max(1,Math.round(s/60))+' min':''}
function shelf(){
  root.innerHTML='<h2>Książki</h2><ul class="bk-shelf">'+BOOKS.map(function(b){
    return '<li>'+link(b.id,cover(b)+'<b>'+esc(b.tytul)+'</b><span>'+esc(b.autor)+'</span>')+'</li>'}).join('')+'</ul>';
}
function toc(b){
  root.innerHTML='<p class="bk-nav">'+link('','‹ Książki')+'</p><div class="bk-head">'+cover(b)+'<div><h2>'+esc(b.tytul)+'</h2><p class="bk-aut">'+esc(b.autor)+'</p><p>'+esc(b.opis)+'</p>'+(resume(b)?'<p class="bk-act">'+resume(b)+'</p>':'')+'</div></div>'+
   '<form class="bk-find" role="search"><input type="search" aria-label="Szukaj w książce" placeholder="Szukaj w książce" enterkeyhint="search"><button class="btn">Szukaj</button></form><div class="bk-res" aria-live="polite"></div>'+
   (b.tematy?'<details class="bk-tem"><summary>Indeks tematów</summary>'+b.tematy.map(function(t){return '<h4>'+esc(t[0])+'</h4><ul>'+t[1].map(function(i){return '<li>'+link(b.id+'/'+i,esc(b.sekcje[i].t))+'</li>'}).join('')+'</ul>'}).join('')+'</details>':'')+
   '<ol class="bk-toc'+(b.tematy?' bk-rom':'')+'">'+b.sekcje.map(function(s,i){
     var a=link(b.id+'/'+i,'<span class="bk-n">'+(s.nr!=null?s.nr:i||'')+'</span>'+'<span class="bk-t">'+esc(s.t)+'</span>'+(s.d?'<span class="bk-d">'+dur(s.d)+'</span>':''),'bk-s');
     return (s.cz?'<li class="bk-cz"><h3>'+esc(s.cz[0])+'</h3><p>'+esc(s.cz[1])+'</p></li>':'')+'<li>'+a+(s.s.length&&!b.tematy?'<details><summary>'+('Części: '+s.s.length)+'</summary><ul>'+s.s.map(function(x){return '<li>'+link(b.id+'/'+i+'/'+x[0],esc(x[1]))+'</li>'}).join('')+'</ul></details>':'')+'</li>'}).join('')+'</ol><p class="longnote bk-nota">'+esc(b.nota)+' '+esc(b.lektor||'')+'</p>';
  root.querySelector('form').addEventListener('submit',function(e){e.preventDefault();var i=this.querySelector('input');i.blur();find(b,i.value.trim())});
}
function find(b,q){
  var box=root.querySelector('.bk-res'),nq=norm(q).replace(/\s+/g,' ');
  if(nq.length<3){box.innerHTML='<p class="empty">Wpisz co najmniej 3 litery.</p>';return}
  box.innerHTML='<p class="empty">Szukam…</p>';
  (b.calosc?get('books/'+b.id+'/calosc.json'):Promise.all(b.sekcje.map(function(s,i){return sec(b.id,i)}))).then(function(all){
    var o='',n=0;
    all.forEach(function(h,i){
      var d=document.createElement('div');d.innerHTML=h;
      Array.prototype.forEach.call(d.querySelectorAll('p,li,h4,h5'),function(p,j){
        var t=p.textContent,k=norm(t).indexOf(nq);if(k<0)return;n++;if(n>60)return;
        var a=Math.max(0,k-60);if(a)a=t.indexOf(' ',a)+1;if(a>k)a=k;
        o+='<li>'+link(b.id+'/'+i+'/p'+j,'<b>'+esc(lab(b,i))+'</b><span>'+(a?'…':'')+esc(t.slice(a,k))+'<mark>'+esc(t.slice(k,k+nq.length))+'</mark>'+esc(t.slice(k+nq.length,k+nq.length+80))+'…</span>')+'</li>';
      });
    });
    box.innerHTML='<p class="longnote">'+(n?'Znalezione miejsca: '+n+(n>60?' (pokazuję pierwsze 60)':''):'Nic nie znaleziono.')+'</p>'+(o?'<ul class="bk-hits">'+o+'</ul>':'');
  }).catch(fail);
}
function blocks(){return root.querySelectorAll('.bk-text p,.bk-text li,.bk-text h4,.bk-text h5')}
function read(b,n,at){
  var me=++token;
  return sec(b.id,n).then(function(h){
    if(me!==token)return;
    var s=b.sekcje[n],pn='<p class="bk-pn">'+(n>0?link(b.id+'/'+(n-1),'‹ Poprzednia','btn bk-go'):'<span></span>')+(n<b.sekcje.length-1?link(b.id+'/'+(n+1),'Następna ›','btn bk-go'):'<span></span>')+'</p>';
    root.innerHTML='<p class="bk-nav">'+link(b.id,'‹ '+esc(b.tytul)+': spis treści')+'</p>'+(part(b,n)?'<p class="bk-part">'+esc(part(b,n))+'</p>':'')+'<h2>'+esc(lab(b,n))+'</h2>'+(s.d?'<div class="bk-listen"><button type="button" class="btn bk-play" data-play><span class="ic"></span><span class="tx"></span></button><span class="bk-d">'+dur(s.d)+'</span></div>':'')+'<div class="bk-text">'+h+'</div>'+pn;
    var m=mark(b.id),el=null;
    if(at==='-')el=m&&m.n===n&&m.p?blocks()[m.p]:null;
    else if(/^p\d+$/.test(at||'')){el=blocks()[+at.slice(1)];if(el)el.classList.add('bk-hit')}
    else if(at)el=document.getElementById(at);
    if(s.d){
      root.querySelector('[data-play]').addEventListener('click',function(){P.toggle(b,n)});
      s.s.forEach(function(x){var e=document.getElementById(x[0]);if(!e||x[2]==null)return;var k=document.createElement('button');k.type='button';k.className='bk-from';k.setAttribute('aria-label','Słuchaj od: '+x[1]);k.addEventListener('click',function(){P.play(b,n,x[2])});e.appendChild(k)});
    }
    cur={id:b.id,n:n};P.paint();
    if(el)el.scrollIntoView({block:at[0]==='p'?'center':'start'});else window.scrollTo(0,0);
    save();
    if(document.fonts&&document.fonts.status!=='loaded'&&el)document.fonts.ready.then(function(){if(me===token&&!root.dataset.moved)el.scrollIntoView({block:'start'})});
  });
}
function save(){
  if(!cur||document.getElementById('tab-ksiazki').hidden)return;
  var bl=blocks(),p=0;
  for(var i=0;i<bl.length;i++){if(bl[i].getBoundingClientRect().bottom>20){p=i;break}}
  ls('introibo-book-'+cur.id,JSON.stringify({n:cur.n,p:window.scrollY<80?0:p}));
}
/* Odtwarzacz: jeden na całą aplikację, gra dalej po zmianie zakładki, pamięta miejsce w każdym rozdziale */
var P=(function(){
  var a=null,bar=null,b=null,n=0,seek=-1,drag=false,last=0,RATES=[1,1.15,1.3,1.5,.85],q=function(s){return bar.querySelector(s)};
  function f(t){t=Math.max(0,Math.floor(t||0));return Math.floor(t/60)+':'+('0'+t%60).slice(-2)}
  function key(){return 'introibo-audio-'+b.id+'-'+n}
  function len(){return b.sekcje[n].d}
  function build(){
    a=new Audio();a.preload='auto';
    bar=document.createElement('div');bar.className='bk-bar';bar.setAttribute('role','region');bar.setAttribute('aria-label','Odtwarzacz');
    bar.innerHTML='<div class="bk-row"><a class="ti" href="#"></a><button type="button" class="ra" aria-label="Tempo czytania"></button><button type="button" class="x" aria-label="Zamknij odtwarzacz">✕</button></div><input type="range" min="0" step="1" aria-label="Miejsce w nagraniu"><div class="bk-row"><span class="t0"></span><span class="mid"><button type="button" class="bw" aria-label="15 sekund wstecz">−15</button><button type="button" class="pl" aria-label="Odtwarzaj"><span class="ic"></span></button><button type="button" class="fw" aria-label="30 sekund do przodu">+30</button></span><span class="t1"></span></div>';
    document.body.appendChild(bar);
    var r=parseFloat(ls('introibo-audio-tempo')||'1');if(RATES.indexOf(r)<0)r=1;a.defaultPlaybackRate=a.playbackRate=r;
    q('.pl').addEventListener('click',flip);
    q('.bw').addEventListener('click',function(){jump(a.currentTime-15)});
    q('.fw').addEventListener('click',function(){jump(a.currentTime+30)});
    q('.x').addEventListener('click',close);
    q('.ra').addEventListener('click',function(){var v=RATES[(RATES.indexOf(a.defaultPlaybackRate)+1)%RATES.length];a.defaultPlaybackRate=a.playbackRate=v;ls('introibo-audio-tempo',String(v));paint()});
    var i=q('input');
    i.addEventListener('input',function(){drag=true;q('.t0').textContent=f(+i.value)});
    i.addEventListener('change',function(){drag=false;jump(+i.value)});
    ['play','pause','waiting','playing'].forEach(function(e){a.addEventListener(e,paint)});
    a.addEventListener('pause',keep);
    a.addEventListener('loadedmetadata',function(){if(seek>=0){a.currentTime=seek;seek=-1}paint()});
    a.addEventListener('timeupdate',function(){paint();if(Math.abs(a.currentTime-last)>5)keep()});
    a.addEventListener('ended',function(){ls(key(),'0');var t=n+1;if(t<b.sekcje.length&&b.sekcje[t].d){var here=cur&&cur.id===b.id&&cur.n===n&&!document.getElementById('tab-ksiazki').hidden;play(b,t,0);if(here)location.hash='#k/'+b.id+'/'+t}else paint()});
    a.addEventListener('error',function(){if(!a.getAttribute('src'))return;a.pause();q('.ti').textContent='Nie udało się wczytać nagrania. Sprawdź internet.';paint()});
    if('mediaSession' in navigator)[['play',flip],['pause',flip],['seekbackward',function(){jump(a.currentTime-15)}],['seekforward',function(){jump(a.currentTime+30)}]].forEach(function(x){try{navigator.mediaSession.setActionHandler(x[0],x[1])}catch(e){}});
    window.addEventListener('pagehide',keep);
  }
  function keep(){if(!b||seek>=0)return;last=a.currentTime;ls(key(),String(Math.floor(a.currentTime>len()-5?0:a.currentTime)))}
  function jump(t){t=Math.min(Math.max(0,t),len()-1);if(a.readyState)a.currentTime=t;else seek=t;paint()}
  function go(){var p=a.play();if(p&&p.catch)p.catch(function(){paint()})}
  function flip(){if(a.paused)go();else a.pause()}
  function play(bk,i,at){
    if(!a)build();
    if(!b||b.id!==bk.id||n!==i){
      if(b)keep();b=bk;n=i;last=0;
      seek=at==null?+(ls(key())||0):at;
      a.src='books/'+b.id+'/audio/'+n+'.m4a';a.playbackRate=a.defaultPlaybackRate;
      q('.ti').textContent=lab(b,n);q('.ti').setAttribute('href','#k/'+b.id+'/'+n);q('input').max=len();
      if('mediaSession' in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:lab(b,n),artist:b.autor,album:b.tytul,artwork:[{src:new URL('books/'+b.id+'/'+b.okladka,document.baseURI).href,sizes:'800x1200',type:'image/jpeg'}]});
    }else if(at!=null)jump(at);
    bar.hidden=false;document.body.classList.add('bk-on');go();paint();
  }
  function toggle(bk,i){if(b&&b.id===bk.id&&n===i)flip();else play(bk,i,null)}
  function close(){a.pause();keep();b=null;a.removeAttribute('src');a.load();bar.hidden=true;document.body.classList.remove('bk-on');paint()}
  function paint(){
    var on=!!(a&&b&&!a.paused);
    if(a&&b){
      var t=seek>=0?seek:a.currentTime;
      if(!drag){q('input').value=t;q('.t0').textContent=f(t)}
      q('input').setAttribute('aria-valuetext',f(t)+' z '+f(len()));q('.t1').textContent=f(len());
      q('.pl').classList.toggle('on',on);q('.pl').setAttribute('aria-label',on?'Pauza':'Odtwarzaj');
      q('.ra').textContent=String(a.defaultPlaybackRate).replace('.',',')+'×';
    }
    var k=root.querySelector('[data-play]');if(!k||!cur)return;
    var me=on&&b.id===cur.id&&n===cur.n,sv=+(ls('introibo-audio-'+cur.id+'-'+cur.n)||0);
    var tx=me?'Pauza':sv>5?'Słuchaj dalej od '+f(sv):'Słuchaj rozdziału',e=k.querySelector('.tx');
    k.classList.toggle('on',me);if(e.textContent!==tx)e.textContent=tx;
  }
  return {play:play,toggle:toggle,paint:paint};
})();
window.addEventListener('scroll',function(){if(!cur)return;clearTimeout(timer);timer=setTimeout(save,250)},{passive:true});
function route(){
  var m=/^#k(?:\/([\w-]*))?(?:\/(\d+))?(?:\/([\w-]+))?$/.exec(location.hash);
  if(!m)return false;
  clearTimeout(timer);cur=null;token++;
  index().then(function(){
    var b=m[1]&&book(m[1]);
    if(!b){shelf();window.scrollTo(0,0);return}
    if(m[2]===undefined||!b.sekcje[+m[2]]){toc(b);window.scrollTo(0,0);return}
    return read(b,+m[2],m[3]);
  }).catch(fail);
  return true;
}
window.IntroiboBooks={route:route};
})();
