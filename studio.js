/* Motion is event-driven. No timers, continuous render loops, or layout-forced restarts. */
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const motionAnimations=new WeakMap();
const activeAnimations=new Set();
const ease='cubic-bezier(.18,.78,.24,1)';
function move(el,keyframes,duration=420,delay=0){
 if(!el||motionPreference.matches||typeof el.animate!=='function')return;
 motionAnimations.get(el)?.cancel();
 const animation=el.animate(keyframes,{duration,delay,easing:ease,fill:delay?'backwards':'none'});
 motionAnimations.set(el,animation);activeAnimations.add(animation);
 const clear=()=>{activeAnimations.delete(animation);if(motionAnimations.get(el)===animation)motionAnimations.delete(el)};
 animation.addEventListener('finish',clear,{once:true});animation.addEventListener('cancel',clear,{once:true});
}
motionPreference.addEventListener?.('change',e=>{if(e.matches)for(const a of activeAnimations)a.cancel()});
const rise=(el,delay=0)=>move(el,[{opacity:.2,translate:'0 12px'},{opacity:1,translate:'0 0'}],420,delay);
const menu=document.querySelector('.menu'),nav=document.querySelector('#nav');
if(menu&&nav){menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'Close':'Menu';if(open)rise(nav)});nav.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='Menu'});}
const data=document.getElementById('project-data');
if(data){
 const projects=JSON.parse(data.textContent), studio=document.querySelector('.studio'), art=document.getElementById('artwork'), img=document.getElementById('artifact-image'), detail=document.getElementById('artifact-detail'), controls=document.getElementById('artifact-controls'), dialog=document.getElementById('artifact-dialog');
 let selected=0,stage=projects[0].start,revision=0;
 const t=(id,value)=>{document.getElementById(id).textContent=value;};
 const setSource=(element,src,fallback)=>{
  const absolute=new URL(src,document.baseURI).href;
  if(element.src!==absolute)element.src=src;
  return element.decode?.().catch(()=>{
   if(element.src!==absolute||!fallback||src===fallback)return;
   element.src=fallback;return element.decode?.().catch(()=>{});
  })??Promise.resolve();
 };
 async function showArtifact(i,{initial=false}={}){
  const id=++revision,p=projects[selected],a=p.artifacts[i];stage=i;
  art.setAttribute('aria-busy',String(!initial));
  motionAnimations.get(img)?.cancel();motionAnimations.get(detail)?.cancel();
  img.alt=a.caption;const jobs=[setSource(img,a.preview||a.src,a.src)];
  detail.hidden=!a.detail;
  if(a.detail){detail.alt='Related '+p.name+' design artifact';jobs.push(setSource(detail,a.detailPreview||a.detail,a.detail))}
  else{detail.removeAttribute('src')}
  art.classList.toggle('with-detail',!!a.detail);art.classList.toggle('portrait',p.slug==='hertz'&&a.label==='Design');
  t('artifact-caption',a.caption);t('artifact-annotation',a.label==='Design'?'Interface evidence':a.label+' evidence');t('case-note',a.note);
  [...controls.querySelectorAll('button')].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  if(!initial){rise(document.getElementById('case-note'));rise(document.getElementById('artifact-caption'))}
  await Promise.all(jobs);
  if(id!==revision)return;art.setAttribute('aria-busy','false');
  move(img,[{opacity:.2,translate:'0 18px',scale:.975},{opacity:1,translate:'0 0',scale:1}],500);
  if(a.detail)move(detail,[{opacity:0,translate:'12px 18px',scale:.975},{opacity:1,translate:'0 0',scale:1}],550,65);
 }
 function showProject(i){
  if(i===selected)return;selected=i;const p=projects[i];studio.style.setProperty('--project-accent',p.accent);document.querySelectorAll('[data-project]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  t('project-scope',p.scope);t('project-domain',p.domain);t('case-type',p.subtitle);t('case-headline',p.headline);t('case-metric',p.metric);t('metric-label',p.label);t('case-impact',p.impact);
  document.getElementById('read-case').href=p.slug+'.html';controls.replaceChildren(...p.artifacts.map((a,j)=>{const b=document.createElement('button');b.type='button';b.dataset.artifact=j;b.textContent=a.label;b.setAttribute('aria-pressed',String(j===p.start));return b;}));showArtifact(p.start);
  rise(document.getElementById('case-headline'));rise(document.getElementById('case-metric'),55);rise(document.getElementById('case-impact'),95);
  move(controls,[{opacity:.35,translate:'0 5px'},{opacity:1,translate:'0 0'}],260);
 }
 document.querySelectorAll('[data-project]').forEach(b=>b.addEventListener('click',()=>showProject(Number(b.dataset.project))));
 controls.addEventListener('click',e=>{const b=e.target.closest('[data-artifact]');if(b&&Number(b.dataset.artifact)!==stage)showArtifact(Number(b.dataset.artifact))});
 // Native buttons keep Enter/Space working; arrow keys move between choices.
 function rove(list,attr){list.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;const buttons=[...list.querySelectorAll('button['+attr+']')],index=buttons.indexOf(document.activeElement);if(index<0)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();buttons[next].click()})}
 rove(document.querySelector('.project-list'),'data-project');rove(controls,'data-artifact');
 const zoom=document.getElementById('zoom-artifact');zoom.addEventListener('click',()=>{const a=projects[selected].artifacts[stage];if(!dialog.showModal){window.open(a.src,'_blank','noopener');return;}dialog.querySelector('img').src=a.src;dialog.querySelector('img').alt=a.caption;dialog.querySelector('figcaption').textContent=a.caption;dialog.showModal()});
 dialog.querySelector('[data-close-dialog]').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener('close',()=>{dialog.querySelector('img').removeAttribute('src');zoom.focus()});
 showArtifact(stage,{initial:true});
}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelectorAll('[data-category]').forEach(x=>{const hide=b.dataset.filter!=='all'&&x.dataset.category!==b.dataset.filter;const wasHidden=x.hidden;x.hidden=hide;if(wasHidden&&!hide)rise(x)})}));
const preview=document.getElementById('archive-preview');
if(preview&&matchMedia('(hover:hover)').matches){
 const pic=preview.querySelector('img');
 document.querySelectorAll('.archive-entry').forEach(a=>{a.addEventListener('mouseenter',()=>{pic.src=a.dataset.preview;pic.alt=a.dataset.title;preview.querySelector('p').textContent=a.dataset.title;preview.hidden=false;rise(preview)});a.addEventListener('mouseleave',()=>{preview.hidden=true;pic.removeAttribute('src')})});pic.addEventListener('error',()=>preview.hidden=true);
}
// Each selected heading or proof panel animates once, only on first viewport entry. Static otherwise.
if('IntersectionObserver' in window&&!motionPreference.matches){
 const observer=new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;observer.unobserve(e.target);if(motionPreference.matches)continue;if(e.target.matches('.proof-visual')){e.target.classList.add('motion-proof');const done=event=>{if(event.animationName==='proof-label'&&event.target.closest('.outcome')){e.target.classList.remove('motion-proof');e.target.removeEventListener('animationend',done)}};e.target.addEventListener('animationend',done)}else rise(e.target)}},{threshold:.16,rootMargin:'0px 0px -24px 0px'});
 document.querySelectorAll('.design-thesis h2,.proof-lead h2,.proof-visual,.section-top h2,.practice-title h2,.case-body section h2,.case-body .section h2,.next-dossier h2,.end h2').forEach(el=>observer.observe(el));
}
// No geometry read on every scroll: cache section positions after actual layout changes.
const progress=document.querySelector('.reading-progress>div');
if(progress){
 const links=[...document.querySelectorAll('.reading-nav a')];
 const sections=links.map(a=>({link:a,section:document.getElementById(decodeURIComponent(a.hash.slice(1)))})).filter(x=>x.section);
 let offsets=[],height=1,frame=0,current=null,dirty=true;
 const measure=()=>{const y=scrollY;height=Math.max(1,document.documentElement.scrollHeight-innerHeight);offsets=sections.map(x=>({link:x.link,top:x.section.getBoundingClientRect().top+y})).sort((a,b)=>a.top-b.top);dirty=false};
 const update=()=>{frame=0;if(dirty)measure();const y=scrollY;progress.style.transform='scaleX('+Math.max(0,Math.min(1,y/height))+')';let next=offsets[0]?.link;for(const s of offsets){if(s.top<=y+300)next=s.link;else break}if(next!==current){current?.classList.remove('reading-active');current?.removeAttribute('aria-current');next?.classList.add('reading-active');next?.setAttribute('aria-current','location');current=next}};
 const queue=()=>{if(!frame)frame=requestAnimationFrame(update)};
 const invalidate=()=>{dirty=true;queue()};
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',invalidate,{passive:true});addEventListener('load',invalidate,{once:true});
 if('ResizeObserver' in window)new ResizeObserver(invalidate).observe(document.body);
 document.fonts?.ready.then(invalidate);
 update();
}
