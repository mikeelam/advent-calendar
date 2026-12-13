/* The Elam Job: scratchpad + step-by-step hint nudges. Additive: one <script> tag per page.
   Never reads, writes or clears any storage key except those starting with "elamjob.pad.v1.". */
(function(){
 'use strict';
 var m=/\/d(\d\d)\.html$/.exec(location.pathname);
 if(!m)return;
 var day=m[1], dayNum=String(parseInt(day,10));
 var PFX='elamjob.pad.v1.'+day+'.';
 var K_NOTES=PFX+'notes', K_DRAW=PFX+'draw', K_HINT=PFX+'hint';
 var base=(document.currentScript&&document.currentScript.src)?document.currentScript.src.replace(/[^\/]*$/,''):'pad/';

 function lsGet(k){try{return window.localStorage.getItem(k);}catch(e){return null;}}
 function lsSet(k,v){try{window.localStorage.setItem(k,v);return true;}catch(e){return false;}}
 function lsDel(k){try{window.localStorage.removeItem(k);}catch(e){}}

 function ready(fn){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn();
 }

 /* ---- CSS ---- */
 try{
  var l=document.createElement('link');l.rel='stylesheet';l.href=base+'pad.css';document.head.appendChild(l);
 }catch(e){}

 /* ---- Scratchpad ---- */
 function buildPad(){
  var wrap=document.querySelector('.wrap');
  if(!wrap||document.getElementById('elamjob-pad-root'))return;
  var sec=document.createElement('section');
  sec.className='ejp';sec.id='elamjob-pad-root';
  sec.innerHTML=
   '<button type="button" class="ejp-toggle" id="ejp-toggle" aria-expanded="false" aria-controls="ejp-panel">Scratchpad</button>'+
   '<div class="ejp-panel" id="ejp-panel">'+
    '<label class="ejp-label" for="ejp-notes">Notes</label>'+
    '<textarea class="ejp-notes" id="ejp-notes" rows="5" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Your notes for day '+dayNum+'."></textarea>'+
    '<div class="ejp-tools" role="toolbar" aria-label="Drawing tools">'+
     '<button type="button" class="ejp-btn" id="ejp-pen" aria-pressed="true">Pen</button>'+
     '<button type="button" class="ejp-btn" id="ejp-eraser" aria-pressed="false">Eraser</button>'+
     '<button type="button" class="ejp-btn ejp-sw" data-c="#f5b93a" aria-label="Amber pen" aria-pressed="true"><i style="background:#f5b93a"></i></button>'+
     '<button type="button" class="ejp-btn ejp-sw" data-c="#e3e8f0" aria-label="White pen" aria-pressed="false"><i style="background:#e3e8f0"></i></button>'+
     '<button type="button" class="ejp-btn ejp-sw" data-c="#e5484d" aria-label="Red pen" aria-pressed="false"><i style="background:#e5484d"></i></button>'+
     '<button type="button" class="ejp-btn" id="ejp-clear">Clear drawing</button>'+
    '</div>'+
    '<div class="ejp-canvas-wrap"><canvas class="ejp-canvas" id="ejp-canvas" width="800" height="600" aria-label="Drawing area. Draw with your finger or a pen."></canvas></div>'+
    '<p class="ejp-note">Saved on this device for day '+dayNum+' only.</p>'+
   '</div>';
  var sig=wrap.querySelector('.sig');
  if(sig&&sig.parentNode===wrap)wrap.insertBefore(sec,sig);
  else{var f=wrap.querySelector('footer');if(f&&f.parentNode===wrap)wrap.insertBefore(sec,f);else wrap.appendChild(sec);}

  var toggle=sec.querySelector('#ejp-toggle'), panel=sec.querySelector('#ejp-panel');
  toggle.addEventListener('click',function(){
   var open=toggle.getAttribute('aria-expanded')==='true';
   toggle.setAttribute('aria-expanded',String(!open));
   panel.classList.toggle('ejp-open',!open);
  });

  /* notes */
  var notes=sec.querySelector('#ejp-notes');
  var saved=lsGet(K_NOTES);if(saved)notes.value=saved;
  var nt=null;
  function saveNotes(){if(nt){clearTimeout(nt);nt=null;}if(notes.value)lsSet(K_NOTES,notes.value);else lsDel(K_NOTES);}
  notes.addEventListener('input',function(){if(nt)clearTimeout(nt);nt=setTimeout(saveNotes,300);});
  notes.addEventListener('blur',saveNotes);
  /* Some pages move things with the arrow keys; typing here must not trigger that. */
  ['keydown','keyup','keypress'].forEach(function(t){notes.addEventListener(t,function(e){e.stopPropagation();});});

  /* canvas */
  var cv=sec.querySelector('#ejp-canvas'), ctx=cv.getContext('2d');
  ctx.lineCap='round';ctx.lineJoin='round';
  var tool='pen', color='#f5b93a', dirty=false, st=null;
  var W=cv.width,H=cv.height;
  function restore(){
   var d=lsGet(K_DRAW);if(!d)return;
   var im=new Image();im.onload=function(){ctx.globalCompositeOperation='source-over';ctx.drawImage(im,0,0,W,H);};im.src=d;
  }
  restore();
  var dt=null;
  function saveDraw(){
   if(dt){clearTimeout(dt);dt=null;}
   if(!dirty)return;
   try{
    var data=ctx.getImageData(0,0,W,H).data,blank=true,i;
    for(i=3;i<data.length;i+=4){if(data[i]){blank=false;break;}}
    if(blank)lsDel(K_DRAW);else lsSet(K_DRAW,cv.toDataURL('image/png'));
   }catch(e){}
   dirty=false;
  }
  function pos(e){
   var r=cv.getBoundingClientRect();
   return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
  }
  function setStyle(p){
   if(tool==='eraser'){ctx.globalCompositeOperation='destination-out';ctx.strokeStyle='#000';ctx.fillStyle='#000';ctx.lineWidth=34;}
   else{ctx.globalCompositeOperation='source-over';ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=(p&&p>0&&p!==0.5)?3+p*6:6;}
  }
  function down(e){
   var p=pos(e);st={x:p.x,y:p.y,id:e.pointerId};
   setStyle(e.pressure);
   ctx.beginPath();ctx.arc(p.x,p.y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();
   dirty=true;
  }
  function move(e){
   if(!st)return;
   var p=pos(e);setStyle(e.pressure);
   var mx=(st.x+p.x)/2,my=(st.y+p.y)/2;
   ctx.beginPath();ctx.moveTo(st.x,st.y);ctx.lineTo(p.x,p.y);ctx.stroke();
   st.x=p.x;st.y=p.y;dirty=true;
  }
  function up(){
   if(!st)return;st=null;
   if(dt)clearTimeout(dt);dt=setTimeout(saveDraw,350);
  }
  if(window.PointerEvent){
   cv.addEventListener('pointerdown',function(e){
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(st)return;
    e.preventDefault();
    try{cv.setPointerCapture(e.pointerId);}catch(x){}
    down(e);
   });
   cv.addEventListener('pointermove',function(e){
    if(!st||e.pointerId!==st.id)return;
    e.preventDefault();
    var list=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];
    if(list.length){for(var i=0;i<list.length;i++)move(list[i]);}else move(e);
   });
   ['pointerup','pointercancel','lostpointercapture'].forEach(function(t){
    cv.addEventListener(t,function(e){if(st&&e.pointerId===st.id)up();});
   });
  }else{
   cv.addEventListener('touchstart',function(e){e.preventDefault();if(e.touches.length)down(e.touches[0]);},{passive:false});
   cv.addEventListener('touchmove',function(e){e.preventDefault();if(e.touches.length)move(e.touches[0]);},{passive:false});
   cv.addEventListener('touchend',function(e){e.preventDefault();up();},{passive:false});
   cv.addEventListener('touchcancel',up);
   cv.addEventListener('mousedown',function(e){if(e.button===0)down(e);});
   window.addEventListener('mousemove',move);
   window.addEventListener('mouseup',up);
  }
  /* Never let a finger drag on the canvas scroll the page (older iOS ignores touch-action). */
  cv.addEventListener('touchmove',function(e){e.preventDefault();},{passive:false});
  cv.addEventListener('contextmenu',function(e){e.preventDefault();});

  var penB=sec.querySelector('#ejp-pen'), erB=sec.querySelector('#ejp-eraser');
  function setTool(t){tool=t;penB.setAttribute('aria-pressed',String(t==='pen'));erB.setAttribute('aria-pressed',String(t==='eraser'));}
  penB.addEventListener('click',function(){setTool('pen');});
  erB.addEventListener('click',function(){setTool('eraser');});
  [].forEach.call(sec.querySelectorAll('.ejp-sw'),function(b){
   b.addEventListener('click',function(){
    color=b.getAttribute('data-c');setTool('pen');
    [].forEach.call(sec.querySelectorAll('.ejp-sw'),function(o){o.setAttribute('aria-pressed',String(o===b));});
   });
  });
  var clr=sec.querySelector('#ejp-clear'), clrT=null;
  clr.addEventListener('click',function(){
   if(clr.getAttribute('data-arm')!=='1'){
    clr.setAttribute('data-arm','1');clr.textContent='Tap again to clear';clr.classList.add('ejp-warn');
    clrT=setTimeout(disarm,3000);return;
   }
   disarm();
   ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);dirty=false;lsDel(K_DRAW);
  });
  function disarm(){if(clrT)clearTimeout(clrT);clr.removeAttribute('data-arm');clr.textContent='Clear drawing';clr.classList.remove('ejp-warn');}

  function flush(){saveNotes();saveDraw();}
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')flush();});
 }

 /* ---- Existing hints: rewrite text, and reveal one at a time (uses the page's own Hint 1 / Hint 2 buttons) ---- */
 function applyHints(){
  var data=window.ELAM_PAD_HINTS&&window.ELAM_PAD_HINTS[day];
  var b1=document.querySelector('.reveal[aria-controls="h'+dayNum+'a"]');
  var b2=document.querySelector('.reveal[aria-controls="h'+dayNum+'b"]');
  if(!b1||!b2)return;
  if(data&&data.length){
   [['a',0],['b',1]].forEach(function(x){
    var box=document.getElementById('h'+dayNum+x[0]);
    var p=box&&box.querySelector('p');
    if(p&&typeof data[x[1]]==='string'&&data[x[1]])p.textContent=data[x[1]];
   });
  }
  var opened=parseInt(lsGet(K_HINT)||'0',10)||0;
  var msg=document.createElement('p');msg.className='ejp-hint-msg';msg.setAttribute('role','status');msg.hidden=true;
  b2.parentNode.insertBefore(msg,b2.nextSibling);
  function lock(){b2.classList.toggle('ejp-hint-lock',opened<1);}
  lock();
  /* capture phase: runs before the page's own click handler on the button */
  document.addEventListener('click',function(e){
   var t=e.target&&e.target.closest?e.target.closest('.reveal[aria-controls]'):null;
   if(t===b1){if(opened<1){opened=1;lsSet(K_HINT,'1');lock();}msg.hidden=true;}
   else if(t===b2){
    if(opened<1){e.stopPropagation();e.preventDefault();msg.textContent='One step at a time. Open Hint 1 first.';msg.hidden=false;return;}
    msg.hidden=true;
    if(opened<2){opened=2;lsSet(K_HINT,'2');}
   }
  },true);
 }

 function loadHints(cb){
  if(window.ELAM_PAD_HINTS){cb();return;}
  var s=document.createElement('script');s.src=base+'hints.js';s.onload=cb;s.onerror=cb;document.head.appendChild(s);
 }

 ready(function(){
  try{buildPad();}catch(e){}
  try{loadHints(function(){try{applyHints();}catch(e){}});}catch(e){}
 });
})();
