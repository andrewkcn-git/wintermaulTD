window.WM=window.WM||{};
// Any element with data-help="key": hold (touch) or hover (mouse) shows its description.
WM.tooltip=(()=>{
  let box,timer,held=false,start;
  function show(el){const h=el.dataset.text?[el.dataset.title,el.dataset.text]:WM.HELP[el.dataset.help];if(!h)return;
    box.innerHTML='';const b=document.createElement('b'),p=document.createElement('p');
    b.textContent=h[0];p.textContent=el.dataset.cost?h[1]+' Cost: '+el.dataset.cost+' gold.':h[1];box.append(b,p);box.hidden=false;
    const r=el.getBoundingClientRect(),w=box.offsetWidth,ht=box.offsetHeight;
    box.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
    box.style.top=(r.top-ht-10>8?r.top-ht-10:r.bottom+10)+'px'}
  function hide(){clearTimeout(timer);if(box)box.hidden=true}
  const target=e=>e.target.closest&&e.target.closest('[data-help]');
  function init(){box=document.createElement('div');box.className='wm-tip';box.hidden=true;document.body.append(box);
    addEventListener('pointerdown',e=>{const el=target(e);held=false;hide();if(!el)return;start=[e.clientX,e.clientY];
      timer=setTimeout(()=>{held=true;show(el)},400)},true);
    addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>12)clearTimeout(timer)},true);
    ['pointerup','pointercancel'].forEach(n=>addEventListener(n,()=>{start=null;hide()},true));
    // A long press only explains: it must not also buy or sell
    addEventListener('click',e=>{if(held&&target(e)){e.preventDefault();e.stopImmediatePropagation()}held=false},true);
    addEventListener('contextmenu',e=>{if(target(e))e.preventDefault()},true);
    addEventListener('pointerover',e=>{const el=target(e);if(el&&e.pointerType==='mouse')show(el)});
    addEventListener('pointerout',e=>{if(target(e)&&e.pointerType==='mouse')hide()});}
  return{init};
})();
