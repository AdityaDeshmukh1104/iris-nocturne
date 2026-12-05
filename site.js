const names = [
  'The fragrance','Pink pepper','Orris butter','Sandalwood',
  'The infusion','The blend','The pour','The glass','First spray','The sillage'
];
const anchors = [...document.querySelectorAll('.anchors i')];
const panels = [...document.querySelectorAll('.story')];
const backdrops = [...document.querySelectorAll('.set')];
const stage = document.querySelector('.stage');
const bottle = document.querySelector('.bottle-track');
const menu = document.querySelector('#menu');
const chapters = document.querySelector('#chapters');
const markerBox = document.querySelector('.markers');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const stacked = matchMedia('(max-width:1024px) and (orientation:portrait)');

// Screen position (x, y), magnification, yaw, roll, pitch, cap lift, key light.
const shots = [
  [.69,.53,.99,-.35,-.11,.06,0,1.08],
  [.28,.55,.96,1.16,.16,-.12,0,1.22],
  [.72,.54,1.12,3.52,-.18,.09,0,1.15],
  [.28,.54,1.00,5.48,.12,-.06,0,1.22],
  [.69,.52,1.0,6.28,0,0,0,1.15],
  [.29,.53,1.05,6.28,0,0,0,1.22],
  [.69,.53,.99,8.95,0,0,0,1.24],
  [.71,.54,1.02,6.06,-.06,.06,.65,1.30],
  [.72,.54,1.05,5.17,0,0,1.8,1.20],
  [.70,.53,1.08,5.88,-.04,.04,1.8,1.26]
];

function number(i){return String(i+1).padStart(2,'0');}
const ticks = anchors.map((anchor,i)=>{
  const link = document.createElement('a');
  link.href = '#'+anchor.id;
  link.innerHTML = '<small>'+number(i)+'</small>'+names[i];
  chapters.append(link);
  const marker = document.createElement('a');
  marker.href = link.href;
  marker.setAttribute('aria-label','Chapter '+(i+1)+', '+names[i]);
  marker.innerHTML = '<i><b></b></i>';
  markerBox.append(marker);
  return marker;
});

// Keep the editorial pages accessible when the header switches to its compact layout.
for (const shortcut of document.querySelectorAll('header .notebook-link')) {
  const link = shortcut.cloneNode(true);
  link.className = 'menu-shortcut';
  chapters.append(link);
}

function showMenu(open,restore=false){
  chapters.hidden=!open;
  menu.setAttribute('aria-expanded',String(open));
  if(restore) menu.focus();
}
menu.addEventListener('click',()=>showMenu(chapters.hidden));
chapters.addEventListener('click',()=>showMenu(false,true));
document.addEventListener('click',e=>{
  if(!chapters.hidden&&!chapters.contains(e.target)&&!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!chapters.hidden)showMenu(false,true);});

const clamp=(v,low=0,high=1)=>Math.min(high,Math.max(low,v));
const smooth=t=>t*t*(3-2*t);
let step=1,w=1,h=1,bw=1,bh=1,last=-1,request=0;

function layout(){
  step=anchors[1].offsetTop-anchors[0].offsetTop;
  w=stage.clientWidth; h=stage.clientHeight;
  bw=bottle.offsetWidth; bh=bottle.offsetHeight;
  update();
}

function update(){
  request=0;
  const position=clamp(scrollY/step,0,shots.length-1);
  const i=Math.min(shots.length-2,Math.floor(position));
  const local=position-i;
  const active=Math.round(position);
  const blend=reduce.matches?Number(local>=.5):smooth(local);
  const shot=shots[i].map((v,k)=>v+(shots[i+1][k]-v)*blend);
  const [x,y,scale,angle,tilt,pitch,cap,light]=shot;
  // In portrait the grid reserves the space below the active chapter for its model.
  bottle.style.transform = stacked.matches ? 'none' :
    'translate3d('+(w*x-bw/2)+'px,'+(h*y-bh/2)+'px,0) scale('+scale+')';
  window.orvePose={angle,tilt,pitch,cap,light,progress:reduce.matches?active:position};
  window.dispatchEvent(new Event('orvepose'));

  backdrops.forEach((bg,k)=>{
    const op = k===i ? 1 : k===i+1 ? blend : 0;
    bg.style.opacity=String(op);
    if(!reduce.matches){
      bg.style.transform = op > 0.01 ? `scale(${(1.035 - op * 0.035).toFixed(4)})` : 'scale(1.035)';
    }
  });

  if(last!==active){
    panels.forEach((panel,k)=>{
      panel.classList.toggle('active',k===active);
      panel.inert=k!==active;
      panel.setAttribute('aria-hidden',String(k!==active));
      ticks[k].toggleAttribute('aria-current',k===active);
    });
    document.querySelector('#current').textContent=number(active);
    document.querySelector('#scene-name').textContent=names[active];
    last=active;
  }

  const distance=position-active;
  const fade=reduce.matches?1:1-.18*smooth(clamp((Math.abs(distance)-.16)/.34));
  const copy=panels[active];
  copy.style.opacity=String(fade);
  copy.style.translate='0 '+(reduce.matches?0:-distance*52)+'px';

  ticks.forEach((tick,k)=>tick.firstChild.firstChild.style.transform='scaleX('+clamp(position-k+1)+')');
}

function schedule(){if(!request)request=requestAnimationFrame(update);}
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',layout);
reduce.addEventListener('change',layout);
layout();

const hoverEffects=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
const reticle=document.createElement('span');
reticle.className='focus-ring';
reticle.setAttribute('aria-hidden','true');
stage.append(reticle);
function clearHover(){
  stage.classList.remove('pointer-active','over-object');
  stage.style.removeProperty('--depth-x');stage.style.removeProperty('--depth-y');
}
stage.addEventListener('pointermove',event=>{
  if(!hoverEffects.matches||event.pointerType==='touch')return;
  const box=stage.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top;
  const nx=x/box.width,ny=y/box.height;
  stage.style.setProperty('--mx',nx*100+'%');stage.style.setProperty('--my',ny*100+'%');
  stage.style.setProperty('--depth-x',(nx-.5)*14+'px');stage.style.setProperty('--depth-y',(ny-.5)*10+'px');
  reticle.style.transform='translate3d('+x+'px,'+y+'px,0)';
  stage.classList.add('pointer-active');
  stage.classList.toggle('over-object',event.target.tagName==='CANVAS');
},{passive:true});
stage.addEventListener('pointerleave',clearHover);
hoverEffects.addEventListener('change',clearHover);

// Smooth scroll-reveal observer for below-the-fold editorial sections
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reduce.matches) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('in-view'));
}

const materials=[
  {name:'Pink pepper',phase:'Opening note',image:'pepper',alt:'Wrinkled rose-coloured pepper berries',texture:'Dry shell, sparkling edge',blotter:'Look for the turn from rosy spice to cool powder.',chapter:'notes',link:'View the pepper study',story:'Its papery shell suggests a brighter kind of spice. In this composition, that first flash of rose and citrus gives the powdery iris something crisp to open against.'},
  {name:'Orris butter',phase:'Heart note',image:'iris',alt:'Pale branching veins across a ruffled purple iris petal',texture:'Velvet petal, cool powder',blotter:'Follow the soft, earthy impression underneath the floral note.',chapter:'heart',link:'View the iris study',story:'The bloom is the visual reference for Iris Nocturne. Orris comes from the rhizome below it. Its earthy, powdery character softens the pepper and makes the transition into wood feel almost imperceptible.'},
  {name:'Sandalwood',phase:'Base note',image:'wood',alt:'Warm grain and fibrous edges on pale sandalwood chips',texture:'Fine grain, creamy warmth',blotter:'Return to the strip when the sharper opening has faded.',chapter:'dry-down',link:'View the wood study',story:'The base takes its cue from the smooth inside of a fresh shaving. Sandalwood gives the fragrance a quiet warmth, carrying the last trace of iris after the rosy opening has lifted.'}
];
const leaf=document.querySelector('.specimen-photo'),photo=document.querySelector('#specimen-photo');
const zoomButton=document.querySelector('#magnify'),choices=[...document.querySelectorAll('[data-material]')];
function zoomPhoto(open){
  leaf.classList.toggle('zoomed',open);zoomButton.setAttribute('aria-pressed',String(open));
  zoomButton.textContent=open?'View whole specimen':'Magnify specimen';
  leaf.style.removeProperty('--lens-x');leaf.style.removeProperty('--lens-y');
}
zoomButton.addEventListener('click',()=>zoomPhoto(!leaf.classList.contains('zoomed')));
leaf.addEventListener('pointermove',e=>{
  if(!leaf.classList.contains('zoomed')||!hoverEffects.matches)return;
  const r=leaf.getBoundingClientRect();leaf.style.setProperty('--lens-x',(e.clientX-r.left)/r.width*100+'%');
  leaf.style.setProperty('--lens-y',(e.clientY-r.top)/r.height*100+'%');
});
choices.forEach((button,i)=>button.addEventListener('click',()=>{
  const entry=materials[i];zoomPhoto(false);
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  photo.src='assets/'+entry.image+'.jpg';photo.alt=entry.alt;
  for(const [id,key] of Object.entries({'note-title':'name','note-phase':'phase','note-story':'story','note-texture':'texture','note-pair':'blotter','note-chapter':'link'}))
    document.getElementById(id).textContent=entry[key];
  document.getElementById('note-chapter').href='#'+entry.chapter;
}));
