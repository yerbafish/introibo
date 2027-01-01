/* Zakładka „Książki”: spis, czytnik z zapamiętaniem miejsca, wyszukiwarka. Nowa książka = wpis w books/index.json + pliki books/<id>/<nr>.json */
(function(){
'use strict';
var root=document.getElementById('books'),BOOKS=null,CACHE={},cur=null,timer=null,token=0;
var PL={'ą':'a','ć':'c','ę':'e','ł':'l','ń':'n','ó':'o','ś':'s','ź':'z','ż':'z','\u00a0':' '};
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function norm(s){return s.toLowerCase().replace(/[ąćęłńóśźż\u00a0]/g,function(c){return PL[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function get(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})}
function index(){return BOOKS?Promise.resolve(BOOKS):get('books/index.json').then(function(d){return BOOKS=d})}
function sec(id,n){var k=id+'/'+n;return CACHE[k]?Promise.resolve(CACHE[k]):get('books/'+k+'.json').then(function(d){return CACHE[k]=d.html})}
function book(id){return BOOKS.filter(function(b){return b.id===id})[0]}
function mark(id){try{return JSON.parse(ls('introibo-book-'+id)||'null')}catch(e){return null}}
function num(n){return n?n+'. ':''}
function link(h,t,c){return '<a class="'+(c||'')+'" href="#k/'+h+'">'+t+'</a>'}
function fail(){root.innerHTML='<p class="empty">Nie udało się wczytać książki. Sprawdź połączenie z internetem i spróbuj ponownie.</p>'}
function resume(b){var m=mark(b.id);return m&&b.sekcje[m.n]?link(b.id+'/'+m.n+'/-','Czytaj dalej: '+esc(num(m.n)+b.sekcje[m.n].t),'btn bk-go'):''}
function shelf(){
  root.innerHTML='<h2>Książki</h2>'+BOOKS.map(function(b){
    return '<div class="card"><p class="eyebrow">'+esc(b.autor)+'</p><h3>'+link(b.id,esc(b.tytul))+'</h3><p>'+esc(b.opis)+'</p><p class="bk-act">'+resume(b)+link(b.id,'Spis treści','btn bk-go')+'</p><p class="longnote">'+esc(b.nota)+'</p></div>'}).join('');
}
function toc(b){
  root.innerHTML='<p class="bk-nav">'+link('','‹ Książki')+'</p><h2>'+esc(b.tytul)+'</h2><p class="bk-aut">'+esc(b.autor)+'</p>'+
   (resume(b)?'<p class="bk-act">'+resume(b)+'</p>':'')+
   '<form class="bk-find" role="search"><input type="search" aria-label="Szukaj w książce" placeholder="Szukaj w książce" enterkeyhint="search"><button class="btn">Szukaj</button></form><div class="bk-res" aria-live="polite"></div>'+
   '<ol class="bk-toc">'+b.sekcje.map(function(s,i){
     var a=link(b.id+'/'+i,(i?'<span class="bk-n">'+i+'</span>':'<span class="bk-n"></span>')+'<span>'+esc(s.t)+'</span>','bk-s');
     return '<li>'+a+(s.s.length?'<details><summary>'+('Rozdziały: '+s.s.length)+'</summary><ul>'+s.s.map(function(x){return '<li>'+link(b.id+'/'+i+'/'+x[0],esc(x[1]))+'</li>'}).join('')+'</ul></details>':'')+'</li>'}).join('')+'</ol>';
  root.querySelector('form').addEventListener('submit',function(e){e.preventDefault();var i=this.querySelector('input');i.blur();find(b,i.value.trim())});
}
function find(b,q){
  var box=root.querySelector('.bk-res'),nq=norm(q).replace(/\s+/g,' ');
  if(nq.length<3){box.innerHTML='<p class="empty">Wpisz co najmniej 3 litery.</p>';return}
  box.innerHTML='<p class="empty">Szukam…</p>';
  Promise.all(b.sekcje.map(function(s,i){return sec(b.id,i)})).then(function(all){
    var o='',n=0;
    all.forEach(function(h,i){
      var d=document.createElement('div');d.innerHTML=h;
      Array.prototype.forEach.call(d.querySelectorAll('p,li,h4,h5'),function(p,j){
        var t=p.textContent,k=norm(t).indexOf(nq);if(k<0)return;n++;if(n>60)return;
        var a=Math.max(0,k-60);if(a)a=t.indexOf(' ',a)+1;if(a>k)a=k;
        o+='<li>'+link(b.id+'/'+i+'/p'+j,'<b>'+esc(num(i)+b.sekcje[i].t)+'</b><span>'+(a?'…':'')+esc(t.slice(a,k))+'<mark>'+esc(t.slice(k,k+nq.length))+'</mark>'+esc(t.slice(k+nq.length,k+nq.length+80))+'…</span>')+'</li>';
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
    root.innerHTML='<p class="bk-nav">'+link(b.id,'‹ '+esc(b.tytul)+': spis treści')+'</p><h2>'+esc(num(n)+s.t)+'</h2><div class="bk-text">'+h+'</div>'+pn;
    var m=mark(b.id),el=null;
    if(at==='-')el=m&&m.n===n&&m.p?blocks()[m.p]:null;
    else if(/^p\d+$/.test(at||'')){el=blocks()[+at.slice(1)];if(el)el.classList.add('bk-hit')}
    else if(at)el=document.getElementById(at);
    cur={id:b.id,n:n};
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
