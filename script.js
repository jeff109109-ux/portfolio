// 作品分類與詳細預覽
const cards = [...document.querySelectorAll('.card')];
const filters = [...document.querySelectorAll('.filters button')];
const modal = document.getElementById('modal');
let visible = cards.slice(), current = 0, opener = null;
filters.forEach(btn => btn.addEventListener('click', () => {
  filters.forEach(b => {
    const active = b === btn;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  visible = cards.filter(card => btn.dataset.filter === 'all' || card.dataset.category === btn.dataset.filter);
  cards.forEach(card => card.hidden = !visible.includes(card));
  document.getElementById('count').textContent = String(visible.length).padStart(2,'0') + ' 件作品';
}));
function showProject(index) {
  current = (index + visible.length) % visible.length;
  const card = visible[current], img = card.querySelector('img');
  document.getElementById('modalTitle').textContent = card.dataset.number + ' — ' + card.dataset.label;
  document.getElementById('modalCount').textContent = (current + 1) + ' / ' + visible.length;
  const target = document.getElementById('modalImg');
  target.src = img.getAttribute('src'); target.alt = img.alt;
  document.getElementById('modalConcept').replaceChildren(...[...card.querySelector('.concept').children].map(p => p.cloneNode(true)));
  document.getElementById('original').href = img.getAttribute('src');
  document.getElementById('prev').disabled = visible.length < 2;
  document.getElementById('next').disabled = visible.length < 2;
  modal.scrollTop = 0;
}
cards.forEach(card => card.querySelector('button').addEventListener('click', () => {
  opener = card.querySelector('button');
  showProject(visible.indexOf(card)); modal.showModal();
  document.body.style.overflow = 'hidden';
}));
document.getElementById('close').addEventListener('click', () => modal.close());
document.getElementById('prev').addEventListener('click', () => showProject(current - 1));
document.getElementById('next').addEventListener('click', () => showProject(current + 1));
modal.addEventListener('close', () => { document.body.style.overflow = ''; opener?.focus(); });
modal.addEventListener('click', e => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
  }
});
modal.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') { e.preventDefault(); showProject(current - 1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); showProject(current + 1); }
});

// 小圓點＋六個圓環：每圈以不同時間延遲走過游標的真實路徑。
const lens = document.getElementById('lens');
const toggle = document.getElementById('effects');
const rings = [...lens.querySelectorAll('.cursor-ring')];
const dot = lens.querySelector('.cursor-dot');
const stepDelay = 64; // 每個後方圓環比前一圈慢 64 ms
const maxDelay = stepDelay*(rings.length-1);
let enabled = true, active = false, frame = 0, history = [];
function place(element,x,y){
  element.style.transform='translate3d('+x+'px,'+y+'px,0)';
}
function hideRings(){
  active=false;history=[];
  if(frame){cancelAnimationFrame(frame);frame=0;}
  lens.classList.remove('is-visible');
  document.documentElement.classList.remove('custom-cursor');
}
function setEffects(on){
  enabled=Boolean(on);
  toggle.setAttribute('aria-pressed',String(enabled));
  toggle.querySelector('span').textContent=enabled?'ON':'OFF';
  if(!enabled)hideRings();
}
function sample(time){
  if(time<=history[0].t)return history[0];
  for(let i=1;i<history.length;i++){
    const a=history[i-1],b=history[i];
    if(time<=b.t){
      const k=(time-a.t)/Math.max(b.t-a.t,0.001);
      return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};
    }
  }
  return history[history.length-1];
}
function render(now){
  frame=0;
  if(!active||!enabled||!history.length)return;
  const latest=history[history.length-1];
  // 不使用固定距離。每個環取前一個時間點的位置，依序追趕滑鼠。
  rings.forEach((ring,i)=>{
    const p=sample(now-i*stepDelay);
    place(ring,p.x,p.y);
  });
  place(dot,latest.x,latest.y);
  while(history.length>2&&history[1].t<now-maxDelay-32)history.shift();
  // 停止後等最後一圈到達，所有圓環保留在同一中心，不淡出。
  if(now-latest.t<maxDelay)frame=requestAnimationFrame(render);
}
function updateRings(event){
  if(!enabled||event.pointerType==='touch')return;
  const x=event.clientX,y=event.clientY,t=performance.now();
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  if(!active){
    history=[{x,y,t}];active=true;
    rings.forEach(r=>place(r,x,y));
  }else{
    const previous=history[history.length-1];
    // 靜止很久再移動時，保留原本位置直到這次動作真正開始。
    if(t-previous.t>32)history.push({x:previous.x,y:previous.y,t:t-12});
    history.push({x,y,t});
  }
  place(dot,x,y);place(rings[0],x,y);
  lens.classList.add('is-visible');
  document.documentElement.classList.add('custom-cursor');
  if(!frame)frame=requestAnimationFrame(render);
}
document.addEventListener('mousemove',updateRings,{passive:true,capture:true});
document.addEventListener('pointermove',event=>{if(event.pointerType==='pen')updateRings(event);},{passive:true,capture:true});
document.documentElement.addEventListener('mouseleave',hideRings);
window.addEventListener('blur',hideRings);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideRings();});
toggle.addEventListener('click',()=>setEffects(!enabled));
setEffects(true);
