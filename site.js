const $=s=>document.querySelector(s), panel=$('#screen'), v=$('#movie'), tabs=$('#tabs'), grid=$('.grid');
let queue=films, idx=0, timer, pushed=false;
const rootURL=location.href.split('#')[0];
const cats=['全部','本期新作','镜头实验','风格短片','横屏','竖屏',...new Set(films.map(f=>f[3]))];
const fmt=n=>String(n).padStart(2,'0');
function render(tag){
 queue=tag==='镜头实验'?motion.map(key=>films.find(f=>f[0]===key)):tag==='风格短片'?films.filter(f=>series.includes(f[0])):tag===cats[1]?films.slice(0,premiereCount):films.filter(f=>tag===cats[0]||f[3]===tag||(tag==='横屏'&&f[4]>1)||(tag==='竖屏'&&!(f[4]>1)));
 $('#playAll').disabled=!queue.length;
 $('#count').textContent=fmt(queue.length);
 [...tabs.children].forEach(b=>b.setAttribute('aria-pressed',String(tag===b.textContent)));
 grid.replaceChildren(...queue.map(([slug,title,secs,category,ratio,credit],i)=>{
  const b=document.createElement('button');b.className='tile';if(ratio>1)b.classList.add('scope');if(films.slice(0,premiereCount).some(f=>f[0]===slug))b.classList.add('premiere');
  b.innerHTML='<div class="poster"><img loading="lazy" alt="" width="630" height="1120" src="media/'+slug+'.webp"><svg><use href="#play"/></svg><span>'+fmt(Math.floor(secs/60))+':'+fmt(secs%60)+'</span></div><strong>'+title+'</strong><small>'+[category,credit].filter(Boolean).join(' · ')+'</small>';
  if(notes[slug]){const line=document.createElement('span');line.className='story';line.textContent=notes[slug][1];b.append(line);b.querySelector('small').textContent=notes[slug][0]+' · '+credit}
  b.onclick=()=>openFilm(i);return b
 }))
}
for(const tag of cats){const b=document.createElement('button');b.textContent=tag;b.onclick=()=>{render(tag);history.replaceState(null,'',rootURL+(tag===cats[1]?'#new':tag==='镜头实验'?'#motion':tag==='风格短片'?'#series':tag==='横屏'?'#wide':tag==='竖屏'?'#tall':''))};tabs.append(b)}
render(location.hash==='#new'?cats[1]:cats[0]);
function openFilm(i,route=true){
 if(!queue.length)return;
 idx=(i+queue.length)%queue.length;
 const [slug,title,secs,category]=queue[idx];
 const ratio=queue[idx][4]||.5625;$('#theater').style.setProperty('--ar',ratio);$('#theater').classList.toggle('wide',ratio>1);
 if(route){
  if(!panel.open){history.pushState(null,'','#'+slug);pushed=true}
  else history.replaceState(null,'','#'+slug)
 }
 if(!panel.open)panel.showModal();
 $('#name').textContent=title;document.title=title+' · 瞬间放映室';
 $('#type').textContent=[category,queue[idx][5]].filter(Boolean).join(' · ')+'　/　'+secs+' 秒';
 $('#position').textContent=fmt(idx+1)+'　/　'+fmt(queue.length);
 $('#fallback').hidden=true;
 for(const sel of ['#prev','#next'])$(sel).disabled=queue.length<2;
 v.poster='media/'+slug+'.webp?v='+secs;v.src=(["baton", "ringside", "edition", "bellows", "swifts"].includes(slug)?'/short-film-motion/media/':'media/')+slug+'.mp4?v='+secs;
 v.play().catch(()=>{})
}
function stop(){
 v.pause();v.removeAttribute('src');v.load();panel.close();document.title='瞬间放映室 · AI 短片选集'
}
function closeFilm(){
 stop();
 if(pushed){pushed=false;history.back()}else history.replaceState(null,'',rootURL)
}
function loadRoute(){
 const slug=location.hash.slice(1);
 const section={motion:'镜头实验',new:cats[1],series:'风格短片',wide:'横屏',tall:'竖屏'}[slug];if(typeof section==='string')render(section);
 if(!films.some(f=>f[0]===slug)){if(panel.open)stop();pushed=false;return}
 if(!queue.some(f=>f[0]===slug))render(cats[0]);
 openFilm(queue.findIndex(f=>f[0]===slug),false)
}
window.addEventListener('popstate',loadRoute);
$('#feature').onclick=$('#art').onclick=()=>{if(!queue.some(f=>f[0]==='compas'))render(cats[0]);openFilm(queue.findIndex(f=>f[0]==='compas'))};
$('#playAll').onclick=()=>{$('#auto').checked=true;openFilm(0)};
$('#prev').onclick=()=>openFilm(idx-1);
$('#next').onclick=()=>openFilm(idx+1);
$('#back').onclick=closeFilm;
panel.oncancel=e=>{e.preventDefault();closeFilm()};
panel.onclick=e=>{if(e.target===panel)closeFilm()};
v.onended=()=>{if($('#auto').checked&&idx<queue.length-1)openFilm(idx+1)};
document.addEventListener('keydown',e=>{
 if(!panel.open||['VIDEO','INPUT'].includes(e.target.tagName))return;
 if(e.key==='ArrowRight')openFilm(idx+1);
 if(e.key==='ArrowLeft')openFilm(idx-1);
});
async function send(single){
 const url=single?rootURL+'#'+queue[idx][0]:rootURL+(['#motion','#new','#series','#wide','#tall'].includes(location.hash)?location.hash:'');
 const title=single?'《'+queue[idx][1]+'》 · 瞬间放映室':'瞬间放映室 · AI 短片选集';
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){
  try{await navigator.share({title,url});return}catch(e){if(e.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(url);
  const t=$('#toast');(panel.open?$('#theater'):document.body).append(t);
  t.textContent=single?'本片链接已复制':'片单链接已复制';t.style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>t.style.opacity=0,1800)
 }catch(e){
  if(!single){prompt('复制片单链接',url);return}
  const wrap=$('#fallback');wrap.hidden=false;const input=wrap.firstElementChild;input.value=url;input.select();input.onblur=()=>wrap.hidden=true
 }
}
$('#shareAll').onclick=()=>send(false);
$('#send').onclick=()=>send(true);
loadRoute()
