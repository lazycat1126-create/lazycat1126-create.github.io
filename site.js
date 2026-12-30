"use strict";
const $ = (q,el=document)=>el.querySelector(q);
const $$ = (q,el=document)=>Array.from(el.querySelectorAll(q));
const menus = $$("header details");
function closeMenus(except) {
  for (const item of menus) if(item !== except) item.open = false;
}
document.addEventListener("click",e=>closeMenus(e.target.closest("header summary")?.parentElement));
document.addEventListener("focusin",e=>closeMenus(e.target.closest("header details")));
function openAnswer(){
  const id = location.hash.slice(1);
  const block = document.getElementById(id);
  if (block?.matches('.questions details')) block.open = true;
}
openAnswer();
window.addEventListener("hashchange",openAnswer);
const controls=$(".controls"), slides=$$(".slide");
let selected=0;
controls?.addEventListener("click",e=>{
  const cmd=e.target.closest('button')?.dataset.cmd;
  if(!cmd) return;
  selected=(selected+(cmd==="next"?1:-1)+slides.length)%slides.length;
  slides.forEach((s,i)=>s.hidden=i!==selected);
  $(".counter b").textContent="0"+(selected+1);
  $(".counter").classList.toggle("second", selected===1);
});
const modal=$("video")?.closest("dialog"), video=$("video"), figure=$("figure"), shots=$$(".shot");
let current=0;
function show(index){
  current=(index+shots.length)%shots.length;
  const shot=shots[current];
  const image=$("img",figure);
  image.src=shot.href;
  image.alt=$("img",shot).alt;
  $("figcaption span").textContent= (current+1)+" / "+shots.length+"　"+image.alt;
}
if (modal?.showModal) {
  shots.forEach((shot,i)=>shot.addEventListener('click',e=>{
    if(e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    video.hidden=true;
    figure.hidden=false;
    show(i);
    modal.showModal();
  }));
  $(".film").addEventListener("click",e=>{
    if(e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    video.hidden=false;
    figure.hidden=true;
    video.src=e.currentTarget.href;
    modal.showModal();
    video.play().catch(()=>{});
  });
  modal.addEventListener('click',e=>{
    const cmd=e.target.closest("button")?.dataset.cmd;
    if(cmd==='close'||e.target===modal) modal.close();
    else if(cmd) show(current+(cmd==="next"?1:-1));
  });
  modal.addEventListener('close',()=>{
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') closeMenus();
  if(modal?.open&&!figure.hidden){
    if(e.key==='ArrowRight') show(current+1);
    if(e.key==='ArrowLeft') show(current-1);
  }
});
if(location.protocol==='https:'){
  for (const a of $$('a[href*="index.html"]')) {
    if(a.origin===location.origin) a.href=a.href.replace(/index\.html(?=#|$)/,'');
  }
}
