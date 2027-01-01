(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var st={scope:'full',date:null,v:'1962',tab:'msza',method:'mw',range:null};
var cache={},DES=null,CHA={};
var MON=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
var DOW=['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'];
function pad(n){return (n<10?'0':'')+n}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function parse(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function getJSON(url){return fetch(url).then(function(r){if(!r.ok)throw 0;return r.json()})}
function inline(t){
  // {{...}} markers -> rubric spans; leading {{℣.}}/{{℟.}} red
  t=esc(t);
  return t.replace(/\{\{([℣℟S]\.?)\}\}/g,'<span class="rv">$1</span>').replace(/\{\{([^}]*)\}\}/g,'<span class="rl">$1</span>');
}
function lines(arr,cls,rob){
  var o='';
  (arr||[]).forEach(function(x,i){
    if(!x)return;
    var tag=(rob&&rob.indexOf(i)>=0)?'<span class="rob" title="Tłumaczenie wygenerowane przez AI">AI</span>':'';
    o+='<p class="'+cls+'" '+(cls==='la'?'lang="la"':'lang="pl"')+'>'+inline(x)+tag+'</p>';
  });
  return o;
}
function cell(txt,cls,lang,bold,rob){
  if(txt==null)return '<div class="cell '+cls+' empty-cell"></div>';
  var parts=String(txt).split('\n'),o='<div class="cell '+cls+'">';
  parts.forEach(function(x,i){
    if(!x)return;
    var tag=(rob&&i===parts.length-1)?'<span class="rob" title="Tłumaczenie wygenerowane przez AI">AI</span>':'';
    o+='<p class="'+cls+(bold?' b':'')+'" lang="'+lang+'">'+inline(x)+tag+'</p>';
  });
  return o+'</div>';
}
function section(s){
  var o='<article class="prop"><h3 class="rub">'+esc(s.title||'')+'</h3>';
  (s.rows||[]).forEach(function(r){
    var la=r[0],pl=r[1],f=r[2]||0;
    if(la==null&&(f&2||s.solo)){o+='<div class="row one'+(f&2?' note':'')+'">'+cell(pl,'pl','pl',!!(f&2),!!(f&1))+'</div>';return}
    o+='<div class="row">'+cell(la,'la','la',false,false)+cell(pl,'pl','pl',false,!!(f&1))+'</div>';
  });
  if(s.wuj&&s.wuj.length)o+='<p class="src">Tekst biblijny wg Biblii Jakuba Wujka.</p>';
  return o+'</article>';
}
function loadMonth(ym){
  if(cache[ym])return Promise.resolve(cache[ym]);
  return getJSON('data/'+ym+'.json').then(function(d){cache[ym]=d;return d});
}
function render(){
  var key=iso(st.date),ym=key.slice(0,7);
  $('#dp').value=key;
  var dd=st.date;
  $('#brandDate').textContent=MON[dd.getMonth()]+' '+dd.getFullYear();
  if(st.range&&(key<st.range.first||key>st.range.last)){
    $('#hero').innerHTML='<p class="date">'+DOW[dd.getDay()]+', '+dd.getDate()+' '+MON[dd.getMonth()]+' '+dd.getFullYear()+'</p><p class="empty">Ten dzień jest poza zakresem aplikacji ('+st.range.first+' do '+st.range.last+').</p>';
    $('#mass').innerHTML='';$('#med').innerHTML='';$('#info').innerHTML='';return;
  }
  Promise.all([loadMonth(ym).catch(function(){return {}})]).then(function(r){
    if(iso(st.date)!==key)return;
    var day=r[0][key];
    var masses=day&&day[st.v==='da'?'DA':'1962'];
    var m0=masses&&masses[0];
    var h=m0&&m0.header&&m0.header[0]||{name:'',rank:[]};
    var rank=(h.rank||[]).filter(function(x){return x&&!/Commemoratio/.test(x)}).join(' · ');
    $('#hero').innerHTML='<p class="date">'+DOW[dd.getDay()]+', '+dd.getDate()+' '+MON[dd.getMonth()]+' '+dd.getFullYear()+'</p><h1>'+esc(h.name||'Brak danych')+'</h1><p class="sub">'+esc(rank)+'</p>';
    // MSZA
    var o='';
    if(!masses||!masses.length)o='<p class="empty">Brak tekstu Mszy dla tego dnia w wybranych rubrykach.</p>';
    else masses.forEach(function(m,mi){
      if(masses.length>1)o+='<h2 class="mhead">'+(m.header&&m.header[0]&&mi>0?esc(m.header[0].name):'Msza '+(mi+1))+'</h2>';
      var CN={violet:'fioletowy',white:'biały',red:'czerwony',green:'zielony',rose:'różowy',black:'czarny'};
      var f='<ul class="facts"><li><span class="k">Gloria</span><span class="v">'+(m.gloria?'tak':'nie')+'</span></li><li><span class="k">Credo</span><span class="v">'+(m.credo?'tak':'nie')+'</span></li>'+(m.preface?'<li><span class="k">Prefacja</span><span class="v">'+esc(m.preface)+'</span></li>':'')+(m.col?'<li><span class="k">Kolor</span><span class="v kol-'+m.col+'">'+CN[m.col]+'</span></li>':'')+'</ul>';
      o+=f;
      var secs=m.sections||[];
      if(st.scope==='read'){
        var i0=-1,i1=-1;
        secs.forEach(function(s,i){var k=s.key||'';if(i0<0&&/^(Lectio|LEKCJA|Lectiones|I\. Lectiones|PROROCTWA)/.test(k))i0=i;if(/^(Evangelium|EWANGELIA|Passio)/.test(k))i1=i});
        if(i0>=0&&i1>=i0)secs=secs.slice(i0,i1+1).filter(function(s){return !/^(POŚWIĘCENIE|OBRZĘD|LITANIA|MSZA|KYRIE|GLORIA|KOLEKTA)/.test(s.key||'')});
      }
      secs.forEach(function(s){o+=section(s)});
    });
    $('#mass').innerHTML='<h2>Msza dnia</h2>'+o;
    renderMed(key);
    renderInfo(key,m0,h,rank);
    if(st.tab!=='ksiazki')window.scrollTo(0,0);
  });
}
var SAINTS={};
function weekKeys(d){var s=new Date(d);s.setDate(s.getDate()-s.getDay());var a=[];for(var i=0;i<7;i++){var x=new Date(s);x.setDate(s.getDate()+i);a.push(iso(x))}return a}
function renderInfo(key,m0,h,rank){
  var wk=weekKeys(st.date),yms=[];wk.forEach(function(k){var y=k.slice(0,7);if(yms.indexOf(y)<0)yms.push(y)});
  Promise.all(yms.map(function(y){return loadMonth(y).catch(function(){return {}})})).then(function(arr){
    if(iso(st.date)!==key)return;
    var M={};arr.forEach(function(x){for(var k in x)M[k]=x[k]});
    var left='<div class="card"><p class="eyebrow">'+(SAINTS[key]?'Święty dnia':'Dzień liturgiczny')+'</p><h3>'+esc(h.name||'')+'</h3><p class="sub">'+esc(rank)+'</p>';
    if(SAINTS[key])left+='<p>'+esc(SAINTS[key])+'</p>';
    else{
      left+='<ul class="facts">'+(m0?'<li><span class="k">Gloria</span><span class="v">'+(m0.gloria?'tak':'nie')+'</span></li><li><span class="k">Credo</span><span class="v">'+(m0.credo?'tak':'nie')+'</span></li>'+(m0.preface?'<li><span class="k">Prefacja</span><span class="v">'+esc(m0.preface)+'</span></li>':''):'')+'</ul><p class="longnote">Ten dzień nie ma własnego świętego w danych aplikacji. Pokazuję rangę i rubryki dnia.</p>';
    }
    left+='</div>';
    var right='<h3 class="rub">Ten tydzień</h3><ul class="week-list">';
    wk.forEach(function(k){
      var dd=parse(k),ms=M[k]&&M[k][st.v==='da'?'DA':'1962'],hh=ms&&ms[0]&&ms[0].header&&ms[0].header[0];
      var rk=hh?(hh.rank||[]).filter(function(x){return x&&!/Commemoratio/.test(x)}).join(' · '):'';
      right+='<li'+(k===key?' class="today"':'')+'><span class="d">'+DOW[dd.getDay()].slice(0,3)+' '+dd.getDate()+'.'+pad(dd.getMonth()+1)+'</span><span class="n"><a href="#" data-gd="'+k+'" style="color:inherit;text-decoration:none">'+esc(hh?hh.name:'brak danych')+'</a><span class="s">'+esc(rk)+'</span></span></li>';
    });
    right+='</ul>';
    $('#info').innerHTML='<h2>Kalendarz</h2><div class="calgrid"><div>'+left+'</div><div>'+right+'</div></div><section class="srcs"><h3>Źródła i uwagi</h3><p>Teksty Mszy: Divinum Officium (łacina i polskie tłumaczenia mszału), Pismo Święte wg Biblii Wujka, Wielka Sobota wg ksiąg sprzed 1955 (tradycjapoznan.pl). Układ rubryk: Divino Afflatu (przed 1955) oraz Missale Romanum 1962.</p><p>Oznaczenie „AI” przy tekście oznacza tłumaczenie wygenerowane przez AI; opisy świętych i rozmyślania w metodzie o. Desurmonta również zostały wygenerowane przez AI w oparciu o „Katechizm modlitwy wewnętrznej” o. Achillesa Desurmonta.</p><p>Rozmyślania bp. Richarda Challonera: przekład z angielskiego (wyd. z 1815) dzieła „Considerations upon Christian Truths and Christian Duties” (1759), w domenie publicznej; cytaty biblijne wg Biblii Wujka, tam gdzie Challoner cytuje dosłownie.</p></section>';
    $$('[data-gd]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();go(parse(a.getAttribute('data-gd')))})});
  });
}
function renderMed(key){
  var o='<h2>Rozważanie</h2><div class="seg" role="group" aria-label="Metoda" style="margin:0 0 14px"><button type="button" data-m="ch" aria-pressed="'+(st.method==='ch')+'">Prawdy i powinności chrześcijańskie</button><button type="button" data-m="mw" aria-pressed="'+(st.method==='mw')+'">Modlitwa wewnętrzna</button></div>';
  if(st.method==='ch'){
    o+='<div class="chtitle"><h3><span>Rozważania o prawdach i powinnościach chrześcijańskich,</span> <span>ułożone w rozmyślania na każdy dzień roku</span></h3><p>bp Richard Challoner, 1759</p></div>';
    var c=CHA&&CHA[key];
    if(c){
      o+='<div class="card"><h3 class="chday">'+esc(c.tytul)+'</h3>'+c.punkty.map(function(p,i){var nm=['pierwszy','drugi','trzeci','czwarty','piąty'][i]||String(i+1);var t=esc(p).replace(/^(Rozważ)( najpierw| po wtóre| po trzecie)?/,'<span class="lead">$1$2</span>');return '<section class="chpt"><h4>Punkt '+nm+'</h4><p>'+t+'</p></section>'}).join('')+'<div class="chwn"><h4>Wniosek</h4><p>'+esc(c.wniosek)+'</p></div>';
    }else o+='<p class="empty">Rozmyślania Challonera są na razie przygotowane na 1–7.12.2026.</p>';
  }else{
    var d=DES&&DES[key];
    if(d){
      o+='<div class="card"><p class="eyebrow">wg o. Achillesa Desurmonta i św. Alfonsa</p><h3>Modlitwa wewnętrzna</h3>';
      d.rozmyslanie.forEach(function(r,i){o+='<h4 class="rub">'+(i===0?'1. Rozmyślanie: ':'')+esc(r.zrodlo)+'</h4><ul>'+r.punkty.map(function(p){return '<li>'+esc(p)+'</li>'}).join('')+'</ul>'});
      o+='<h4 class="rub">2. Pobożne uczucia</h4>';
      d.uczucia.forEach(function(u){o+='<div class="aff"><b>'+esc(u.uczucie)+'</b> <span class="src">(do: '+esc(u.dla)+')</span><p>'+esc(u.tekst)+'</p></div>'});
      o+='<h4 class="rub">3. Prośby i postanowienie</h4><ul>'+d.prosby.map(function(p){return '<li>'+esc(p)+'</li>'}).join('')+'</ul><p><b>Postanowienie:</b> '+esc(d.postanowienie)+'</p>';
      o+='</div>';
    }else o+='<p class="empty">Rozmyślania w tej metodzie są jeszcze w przygotowaniu na ten dzień. Na razie mamy 28.11–6.12.2026 oraz 2.02.2027.</p>';
  }
  $('#med').innerHTML=o;
  $$('[data-m]').forEach(function(b){b.addEventListener('click',function(){st.method=b.getAttribute('data-m');ls('mszalik-method',st.method);render()})});
}
function go(d){st.date=d;ls('mszalik-date',iso(d));render()}
function setTab(t){
  st.tab=t;
  $$('[data-tab]').forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-tab')===t?'true':'false')});
  ['msza','rozwazanie','dzien','ksiazki'].forEach(function(x){$('#tab-'+x).hidden=x!==t});
  document.body.setAttribute('data-tab-on',t);
  if(t!=='ksiazki'&&/^#k/.test(location.hash))history.pushState(null,'',location.pathname+location.search);
  window.scrollTo(0,0);
}
function setV(v){st.v=v;document.body.setAttribute('data-v',v);ls('mszalik-v',v);$$('.seg [data-v]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-v')===v?'true':'false')});render()}
function setS(s){st.scope=s;ls('mszalik-scope',s);$$('[data-s]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-s')===s?'true':'false')});if(st.range&&st.date)render()}
function setL(l){$('#main').setAttribute('data-lang',l);ls('mszalik-l',l);$$('[data-l]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-l')===l?'true':'false')})}
function applySkin(v){
  document.documentElement.setAttribute('data-skin',v);$('#skin').value=v;
  var col={hours:'#F5EFDD',parchment:'#F1E7CF',night:'#14110F',day:'#F6F0E2'}[v];
  $('meta[name=theme-color]').setAttribute('content',col);ls('mszalik-skin',v);
}
var scale=1;function applyScale(){document.documentElement.style.setProperty('--scale',String(scale));ls('mszalik-scale',String(scale))}
$$('[data-tab]').forEach(function(b){b.addEventListener('click',function(){var t=b.getAttribute('data-tab');if(t==='ksiazki'){if(location.hash==='#k')openBooks();else location.hash='#k'}else setTab(t)})});
// Książki mają własne adresy (#k/...), żeby działał przycisk „wstecz”
function openBooks(){if(/^#k(\/|$)/.test(location.hash)){setTab('ksiazki');window.IntroiboBooks.route()}else if(st.tab==='ksiazki')setTab('msza')}
window.addEventListener('hashchange',openBooks);window.addEventListener('popstate',function(){if(!/^#k/.test(location.hash))openBooks()});
$$('.seg [data-v]').forEach(function(b){b.addEventListener('click',function(){setV(b.getAttribute('data-v'))})});
$$('[data-s]').forEach(function(b){b.addEventListener('click',function(){setS(b.getAttribute('data-s'))})});
$$('[data-l]').forEach(function(b){b.addEventListener('click',function(){setL(b.getAttribute('data-l'))})});
$('#skin').addEventListener('change',function(e){applySkin(e.target.value)});
$('#bigger').addEventListener('click',function(){scale=Math.min(1.4,+(scale+.1).toFixed(2));applyScale()});
$('#smaller').addEventListener('click',function(){scale=Math.max(.85,+(scale-.1).toFixed(2));applyScale()});
function shift(n){var d=new Date(st.date);d.setDate(d.getDate()+n);go(d)}
$('#prev').addEventListener('click',function(){shift(-1)});
$('#next').addEventListener('click',function(){shift(1)});
$('#today').addEventListener('click',function(){go(clamp(new Date()))});
$('#dp').addEventListener('change',function(e){if(e.target.value)go(parse(e.target.value))});
function clamp(d){if(!st.range)return d;var k=iso(d);if(k<st.range.first)return parse(st.range.first);if(k>st.range.last)return parse(st.range.last);return d}
// start
var sk=ls('mszalik-skin');applySkin(/^(hours|parchment|night|day)$/.test(sk||'')?sk:'hours');
var sc=parseFloat(ls('mszalik-scale')||'1');if(sc>=.85&&sc<=1.4){scale=sc;applyScale()}
Promise.all([getJSON('data/range.json'),getJSON('med/desurmont.json').catch(function(){return {}}),getJSON('data/saints.json').catch(function(){return {}}),getJSON('med/challoner.json').catch(function(){return {}})]).then(function(r){
  st.range=r[0];DES=r[1];SAINTS=r[2];CHA=r[3]||{};
  st.method=ls('mszalik-method');if(st.method!=='mw'&&st.method!=='ch')st.method='mw';
  var v=ls('mszalik-v');if(v==='da'||v==='1962')st.v=v;
  document.body.setAttribute('data-v',st.v);
  $$('.seg [data-v]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-v')===st.v?'true':'false')});
  var l=ls('mszalik-l');if(l)setL(l);
  var sc2=ls('mszalik-scope');if(sc2==='read'||sc2==='full')setS(sc2);
  $('#dp').min=st.range.first;$('#dp').max=st.range.last;
  go(clamp(new Date()));
});
openBooks();
})();
