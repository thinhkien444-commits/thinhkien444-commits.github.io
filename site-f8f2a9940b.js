const icons = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7Z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm7 0h4v14h-4z" fill="currentColor"/></svg>'
};
const tracks = [
  {id:'pan', title:'盼', src:'/pan.mp3', cover:'/pan-cover.webp', duration:225},
  {id:'waves', title:'置身在浪里', src:'/zhishen-zai-langli.mp3', cover:'/waves-cover.webp', duration:192}
];
const audio = document.querySelector('#music-audio');
const player = document.querySelector('.audio-player');
const video = document.querySelector('#live-video');
const progress = document.querySelector('#music-progress');
const toggle = document.querySelector('.player-toggle');
let current = -1, toastTimer;
const time = seconds => `${Math.floor((Number.isFinite(seconds)?seconds:0)/60)}:${String(Math.floor((Number.isFinite(seconds)?seconds:0)%60)).padStart(2,'0')}`;
function toast(message) {
  const box = document.querySelector('.toast');
  clearTimeout(toastTimer); box.textContent=message; box.hidden=false;
  toastTimer=setTimeout(()=>{box.hidden=true;},3200);
}
function updateAudio() {
  const playing=!audio.paused && !audio.ended;
  const badge=document.querySelector('.sound-badge');
  if(badge){
    badge.setAttribute('aria-pressed',String(playing));
    badge.setAttribute('aria-label',playing?'暂停歌曲':'播放歌曲');
    badge.querySelector('textPath').textContent=playing?'正在播放 · 点击暂停 · ':'听一首歌 · 小屋叶子 · ';
  }
  toggle.innerHTML=playing?icons.pause:icons.play;
  toggle.setAttribute('aria-label',playing?'暂停歌曲':'播放歌曲');
  document.querySelectorAll('[data-track]').forEach(button=>{
    const track=tracks.find(t=>t.id===button.dataset.track);
    const active=playing && current>=0 && track.id===tracks[current].id;
    button.setAttribute('aria-label',`${active?'暂停':'播放'}《${track.title}》`);
    button.setAttribute('aria-pressed',String(active));
    if(button.classList.contains('play-track')) button.innerHTML=active?icons.pause:icons.play;
    const indicator=button.querySelector('.moment-indicator');
    if(indicator)indicator.innerHTML=active?icons.pause:icons.play;
  });
  const duration=Number.isFinite(audio.duration)?audio.duration:tracks[current]?.duration||0;
  document.querySelector('.current-time').textContent=time(audio.currentTime);
  document.querySelector('.duration').textContent=time(duration);
  if(document.activeElement!==progress) progress.value=duration?Math.round(audio.currentTime/duration*1000):0;
  progress.setAttribute('aria-valuetext',`${time(audio.currentTime)}，全长 ${time(duration)}`);
}
async function playTrack(index, force=false) {
  const track=tracks[index]; if(!track)return;
  player.hidden=false; document.body.classList.add('has-player');
  if(current===index && !audio.paused && !force) {audio.pause();return;}
  if(current!==index) {
    current=index; audio.src=track.src;
    document.querySelector('.player-title').textContent=track.title;
    document.querySelector('.player-cover').src=track.cover;
    document.querySelector('.player-cover').alt=`《${track.title}》封面`;
    progress.value=0;
    if('mediaSession' in navigator && 'MediaMetadata' in window){
      navigator.mediaSession.metadata=new MediaMetadata({title:track.title,artist:'小屋叶子',artwork:[{src:location.origin+track.cover,type:'image/webp'}]});
    }
  }
  video?.pause();
  try {await audio.play();} catch {toast('暂时无法播放，请再点一次试试。');}
  updateAudio();
}
document.querySelectorAll('[data-track]').forEach(button=>button.addEventListener('click',()=>playTrack(tracks.findIndex(t=>t.id===button.dataset.track))));
document.querySelectorAll('[data-listen]').forEach(button=>button.addEventListener('click',()=>playTrack(Math.max(current,0))));
toggle.addEventListener('click',()=>playTrack(Math.max(current,0)));
document.querySelector('.player-prev').addEventListener('click',()=>playTrack((Math.max(current,0)+tracks.length-1)%tracks.length,true));
document.querySelector('.player-next').addEventListener('click',()=>playTrack((current+1)%tracks.length,true));
document.querySelector('.player-close').addEventListener('click',()=>{audio.pause();player.hidden=true;document.body.classList.remove('has-player');});
progress.addEventListener('input',()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(progress.value)/1000*audio.duration;updateAudio();});
['play','pause','timeupdate','loadedmetadata','ended'].forEach(event=>audio.addEventListener(event,updateAudio));
audio.addEventListener('error',()=>{toast('歌曲加载失败，请检查网络后重试。');updateAudio();});
audio.addEventListener('play',()=>video?.pause());
if('mediaSession' in navigator){
  for(const [action,handler] of Object.entries({play:()=>playTrack(Math.max(current,0),true),pause:()=>audio.pause(),previoustrack:()=>playTrack((Math.max(current,0)+tracks.length-1)%tracks.length,true),nexttrack:()=>playTrack((current+1)%tracks.length,true)})){
    try{navigator.mediaSession.setActionHandler(action,handler);}catch{}
  }
}
if(video){
  const shell=document.querySelector('.video-shell'), videoProgress=document.querySelector('.video-progress');
  const videoToggle=document.querySelector('.video-toggle'), mute=document.querySelector('.video-mute');
  const updateVideo=()=>{
    shell.classList.toggle('is-playing',!video.paused&&!video.ended);
    videoToggle.textContent=video.paused?'播放':'暂停';
    videoToggle.setAttribute('aria-label',video.paused?'播放现场视频':'暂停现场视频');
    document.querySelector('.video-time').textContent=`${time(video.currentTime)} / ${time(Number.isFinite(video.duration)?video.duration:49)}`;
    if(document.activeElement!==videoProgress)videoProgress.value=video.duration?Math.round(video.currentTime/video.duration*1000):0;
    videoProgress.setAttribute('aria-valuetext',time(video.currentTime));
    mute.textContent=video.muted?'开启声音':'静音';
  };
  const toggleVideo=async()=>{
    if(!video.paused){video.pause();return;}
    audio.pause();
    try{await video.play();}catch{toast('视频暂时无法播放，请再试一次。');}
  };
  document.querySelector('.video-play').addEventListener('click',toggleVideo);
  videoToggle.addEventListener('click',toggleVideo);
  video.addEventListener('click',toggleVideo);
  video.addEventListener('play',()=>{
    audio.pause();
    player.hidden=true;
    document.body.classList.remove('has-player');
  });
  ['play','pause','ended','timeupdate','loadedmetadata','volumechange'].forEach(event=>video.addEventListener(event,updateVideo));
  video.addEventListener('error',()=>toast('视频加载失败，请检查网络后重试。'));
  videoProgress.addEventListener('input',()=>{if(Number.isFinite(video.duration))video.currentTime=Number(videoProgress.value)/1000*video.duration;updateVideo();});
  mute.addEventListener('click',()=>{video.muted=!video.muted;});
  document.querySelector('.video-fullscreen').addEventListener('click',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else if(shell.requestFullscreen)await shell.requestFullscreen();else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();else toast('可以横转手机观看视频。');}catch{toast('可以横转手机观看视频。');}
  });
}
const menuToggle=document.querySelector('.menu-toggle'), nav=document.querySelector('.main-nav');
const header=document.querySelector('.page-header');
const hero=document.querySelector('.hero');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let scrollQueued=false;
function updateScrollDecor(){
  header.classList.toggle('is-scrolled',scrollY>48);
  if(hero && !reducedMotion.matches){
    hero.style.setProperty('--flourish-offset',`${Math.min(scrollY*.09,55)}px`);
  }
  scrollQueued=false;
}
window.addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(updateScrollDecor);}},{passive:true});
updateScrollDecor();
function closeMenu(){nav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');menuToggle.textContent='菜单';}
menuToggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'收起':'菜单';});
nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('open')){closeMenu();menuToggle.focus();}});
document.addEventListener('click',event=>{if(!event.target.closest('.page-header'))closeMenu();});
const dialog=document.querySelector('.qr-dialog');
document.querySelectorAll('[data-qr]').forEach(button=>button.addEventListener('click',()=>dialog.showModal()));
document.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(button.dataset.copy);toast(`已复制：${button.dataset.copy}`);}catch{toast(`请复制账号：${button.dataset.copy}`);}
}));
if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}});},{threshold:.08});
  document.documentElement.classList.add('js');
  document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
}

// Canvas adaptation of the supplied GhostCursor settings (no React runtime needed).
(() => {
  const config={color:'#B497CF',size:80,trailLength:50,inertia:.5,turbulence:.5,drift:.3,bloomStrength:.6,grainIntensity:.05,detail:1,brightness:1,bloomRadius:1,edgeIntensity:0,fadeDelayMs:1000,fadeDurationMs:1500,clickPuff:true,intro:true};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(any-pointer: fine)');
  const canvas=document.createElement('canvas');
  canvas.className='ghost-cursor'; canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d'); if(!ctx)return;
  document.body.append(canvas);
  const rgb=config.color.match(/\w\w/g).map(v=>parseInt(v,16)).join(',');
  const trail=Array.from({length:config.trailLength},()=>({x:0,y:0}));
  const puffs=[];
  let target={x:0,y:0},active=false,lastMove=0,frame=0,previous=0;
  const enabled=()=>pointer.matches&&!motion.matches&&!document.hidden;
  function resize(){const dpr=Math.min(devicePixelRatio||1,1.5)*config.detail;canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  function clear(){ctx.clearRect(0,0,innerWidth,innerHeight);}
  function reset(){cancelAnimationFrame(frame);frame=0;previous=0;active=false;puffs.length=0;clear();}
  function seed(x,y){target={x,y};trail.forEach(p=>{p.x=x;p.y=y;});active=true;}
  function glow(x,y,r,a){const gradient=ctx.createRadialGradient(x,y,0,x,y,r);gradient.addColorStop(0,`rgba(${rgb},${a})`);gradient.addColorStop(.35,`rgba(${rgb},${a*.6})`);gradient.addColorStop(1,`rgba(${rgb},0)`);ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  function draw(now){
    frame=0;if(!enabled()){reset();return;}
    const dt=Math.min((now-(previous||now-16.7))/16.7,2);previous=now;
    const fade=Math.max(0,1-Math.max(0,now-lastMove-config.fadeDelayMs)/config.fadeDurationMs);
    clear();
    if(fade>0&&active){
      let lead=target;
      trail.forEach((p,i)=>{
        const follow=1-Math.pow(1-(i===0?.24:.34)*(1-config.inertia*.5),dt);
        p.x+=(lead.x-p.x)*follow;p.y+=(lead.y-p.y)*follow;lead=p;
        const t=1-i/trail.length;
        if(i%2===0){const wobble=Math.sin(now*.0016+i*.45)*config.turbulence*(1-t)*9;
          glow(p.x+wobble,p.y+Math.cos(now*.001+i*.35)*config.drift*(1-t)*8,config.size*.5*(.25+.75*t)*(1+config.bloomRadius*.3),fade*.075*t*config.brightness*(1+config.bloomStrength));
        }
      });
    }
    for(let i=puffs.length-1;i>=0;i--){const p=puffs[i],age=(now-p.time)/700;if(age>=1){puffs.splice(i,1);continue;}glow(p.x,p.y,config.size*(.35+age*.9),.32*(1-age)*config.brightness);}
    if(fade>0||puffs.length)frame=requestAnimationFrame(draw);else{active=false;previous=0;}
  }
  function wake(){if(!frame&&enabled())frame=requestAnimationFrame(draw);}
  window.addEventListener('pointermove',event=>{if(event.pointerType==='touch'||!enabled())return;if(!active)seed(event.clientX,event.clientY);target={x:event.clientX,y:event.clientY};lastMove=performance.now();wake();},{passive:true});
  window.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'||!enabled()||!config.clickPuff)return;if(!active)seed(event.clientX,event.clientY);lastMove=performance.now();puffs.push({x:event.clientX,y:event.clientY,time:lastMove});if(puffs.length>8)puffs.shift();wake();},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{lastMove=performance.now()-config.fadeDelayMs;});
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  motion.addEventListener('change',reset);pointer.addEventListener('change',reset);
  resize();
  if(config.intro&&enabled()){seed(innerWidth*.76,Math.min(innerHeight*.5,400));lastMove=performance.now()-config.fadeDelayMs+350;wake();}
})();
