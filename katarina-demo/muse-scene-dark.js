/* Katarina interactive Muse. Three r160.1, self-hosted through the page import map. */
import * as THREE from 'three';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';

const clamp01 = n => Math.min(1, Math.max(0, Number(n) || 0));
const ease = t => t * t * (3 - 2 * t);
const lerp = (a,b,t) => a+(b-a)*t;
const TURN = Math.PI * 2;
const HOVER = Math.PI * 40 / 180;

/** Math only; p=1 is exactly one revolution. Reduced-motion mode stays still. */
export function musePose(progress, direction, reducedMotion = false) {
  const p = reducedMotion ? 0 : ease(clamp01(progress));
  const hover = reducedMotion ? 0 : direction === 'left' ? -HOVER : direction === 'right' ? HOVER : 0;
  const turnProgress = clamp01(p / .84);
  const lookAtText = ease(clamp01((p - .84) / .16));
  const yaw = turnProgress * TURN - (Math.PI * 62 / 180) * lookAtText + hover * (1 - .75 * p);
  return { p, yaw, side: (hover / HOVER) * (1 - p) };
}

function mountMuse() {
  const host = document.querySelector('#scene');
  const target = document.querySelector('#webgl-muse');
  if (!host || !target) return;
  const fallback = host.querySelector('.figure') || document.querySelector('.figure');
  const canvas = target instanceof HTMLCanvasElement ? target : document.createElement('canvas');
  if (canvas !== target) target.append(canvas);
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position:'absolute', inset:'0', width:'100%', height:'100%',
    display:'block', pointerEvents:'none', opacity:'0',
    transition:'opacity 220ms ease'
  });

  // Preserve the exact existing fallback inline visibility state.
  const priorVisibility = 'visible';
  const fallbackVisible = () => {
    canvas.style.opacity = '0';
    if (fallback) fallback.style.visibility = priorVisibility;
    host.removeAttribute('data-muse-rendered');
    host.dataset.museFailed = 'true';
  };
  const rendered = () => {
    canvas.style.opacity = '1';
    if (fallback) fallback.style.visibility = 'hidden';
    host.dataset.museRendered = 'true';
    host.removeAttribute('data-muse-failed');
  };

  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = media.matches;
  let progress = clamp01(parseFloat(getComputedStyle(host).getPropertyValue('--p'))), direction = '', state = musePose(progress, direction, reduced);
  let desired = {...state}, renderer, loaded = false, lost = false, failed = false;
  let visible = true, raf = 0, lastTime = 0, resized = true;
  let bounds, height = 1, width = 1, depth = 1;
  let frameWidth = 0, frameHeight = 0, firstFrame = true;

  let scene, camera, pivot, key, fill, ambient, rim;
  const museMaterials=new Set();
  function updateTheme(){const light=document.documentElement.dataset.katarinaTheme==="light";for(const mat of museMaterials){if(light)mat.color.setHex(0x426b9b);else mat.color.setRGB(.94,.92,.87)}if(key&&fill&&ambient&&rim){key.color.setHex(light?0xe1edff:0xffd5a5);key.intensity=light?3.9:3.60;fill.color.setHex(light?0xd4e7ff:0xa6c8ed);fill.intensity=light?1.85:.72;ambient.color.setHex(light?0xe9f3ff:0x8eabcd);ambient.groundColor.setHex(light?0xa2b9d1:0x1b1715);ambient.intensity=light?.92:.42;rim.color.setHex(light?0xe2edff:0xc8daf1);rim.intensity=light?.82:.40;renderer.toneMappingExposure=light?1.18:1.04}invalidate()}
  window.addEventListener("katarina-theme",updateTheme);
  let journeyState=null, heroVisible=true, journeyYaw=null, journeyPitch=null;
  const finePointer=matchMedia("(hover: hover) and (pointer: fine)");
  let pointerX=0,pointerY=0,pointerYaw=0,pointerPitch=0;
  const silhouette=[]; const projected=new THREE.Vector3();
  function resetPointer(){pointerX=0;pointerY=0;invalidate()}
  window.addEventListener("pointermove",e=>{if(reduced||!finePointer.matches||e.pointerType!=="mouse")return;const x=2*e.clientX/Math.max(1,innerWidth)-1,y=2*e.clientY/Math.max(1,innerHeight)-1; if(Math.abs(x-pointerX)+Math.abs(y-pointerY)<.025)return;pointerX=x;pointerY=y;noteActivity()},{passive:true});
  document.documentElement.addEventListener("pointerleave",resetPointer,{passive:true});
  window.addEventListener("blur",resetPointer);
  // A low-energy, temporary idle breath only in the clearly visible compositions.
  const IDLE_DELAY=450, IDLE_DURATION=30000, IDLE_INTERVAL=1000/12;
  let idleTimer=0, activityAt=performance.now(), idleRoll=0,idleFloat=0;
  function clearIdle(){if(idleTimer){clearTimeout(idleTimer);idleTimer=0;}}
  function noteActivity(){activityAt=performance.now();clearIdle();invalidate();}
  function canSway(){
    if(reduced||!loaded||lost||failed||!visible||document.hidden)return false;
    const j=journeyState?.active?journeyState:null;
    if(j&&((j.alpha??0)<.85||(j.blur??0)>1))return false;
    const r=target.getBoundingClientRect();
    const w=Math.min(r.right,innerWidth)-Math.max(r.left,0),h=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
    return w>Math.max(20,r.width*.35)&&h>Math.max(20,r.height*.35);
  }
  function scheduleIdle(t){
    if(idleTimer||!canSway())return;
    const elapsed=t-activityAt;
    if(elapsed>=IDLE_DURATION&&Math.abs(idleRoll)<.0002)return;
    const wait=elapsed<IDLE_DELAY?Math.max(1,IDLE_DELAY-elapsed):IDLE_INTERVAL;
    idleTimer=setTimeout(()=>{idleTimer=0;invalidate()},wait);
  }
  function invalidate() {
    if (!raf && loaded && !lost && !failed && visible && !document.hidden) {
      raf = requestAnimationFrame(draw);
    }
  }
  function stop() {
    clearIdle();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
  }
  function setPose() {
    desired = musePose(progress, direction, reduced);
    if (reduced) state = {...desired};
    invalidate();
  }
  window.addEventListener('katarina-scroll', e => { progress = clamp01(e.detail); noteActivity(); setPose(); }, {capture:true});
  window.addEventListener('katarina-direction', e => { direction = e.detail; noteActivity(); setPose(); }, {capture:true});
  // Scroll events outside the hero, pointer actions and keyboard navigation
  // wake the short idle sequence. No timer polling in hidden/offscreen views.
  window.addEventListener('scroll',noteActivity,{passive:true,capture:true});
  window.addEventListener('pointerdown',noteActivity,{passive:true,capture:true});
  window.addEventListener('keydown',noteActivity,{capture:true});
  function applyJourney(j) {
    if(!j?.active){
      if(!journeyState)return;
      // Preserve the last orientation through reverse hand-off.
      state.yaw=desired.yaw+Math.atan2(Math.sin((journeyYaw??state.yaw)-desired.yaw),Math.cos((journeyYaw??state.yaw)-desired.yaw));
      journeyState=null;journeyYaw=null;journeyPitch=null;
      if(target.parentElement!==host)host.insertBefore(target,fallback);
      target.classList.remove('journey-canvas');
      host.classList.remove('journey-handoff');
      for(const k of ['left','top','width','height','opacity','filter','visibility','transform'])target.style.removeProperty(k);
      visible=heroVisible;resized=true;invalidate();return;
    }
    if(!journeyState){journeyYaw=state.yaw;journeyPitch=-(Math.PI*20/180)*(1-state.p)}journeyState=j;
    // Keep the 3D canvas inside the hero stacking context until the hero
    // actually leaves the viewport, beneath the interactive second-screen UI.
    const heroOnScreen=host.getBoundingClientRect().bottom>4;
    if(heroOnScreen){if(target.parentElement!==host)host.insertBefore(target,fallback);host.classList.add('journey-handoff')}else {host.classList.remove('journey-handoff');if(target.parentElement!==document.body)document.body.append(target);}
    target.classList.add('journey-canvas');
    Object.assign(target.style,{left:'0px',top:'0px',transform:`translate3d(${j.x}px,${j.y+(j.shiftY||0)}px,0)`,width:j.w+'px',height:j.h+'px',opacity:String(j.alpha||0),filter:'blur('+Math.min(24,j.blur||0)+'px)',visibility:j.alpha>0.015?'visible':'hidden'});
    visible=j.mode!=='off'&&j.alpha>0.015;
    if(visible){invalidate()}else stop();
  }
  window.addEventListener('katarina-journey',e=>applyJourney(e.detail),{capture:true});
  if(window.katarinaJourneyState)applyJourney(window.katarinaJourneyState);
  const motionChanged = e => {
    reduced = e.matches;
    clearIdle();
    if(reduced){idleRoll=idleFloat=0;pointerYaw=pointerPitch=pointerX=pointerY=0;}else{activityAt=performance.now();}
    canvas.style.transition = reduced ? 'none' : 'opacity 220ms ease';
    setPose();
  };
  media.addEventListener?.('change', motionChanged);
  motionChanged(media);

  function fail(err) {
    failed = true;
    stop();
    fallbackVisible();
    console.warn('Muse 3D unavailable; showing static composition.', err);
  }

  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha:true, antialias:true, powerPreference:'low-power',
      preserveDrawingBuffer:false
    });
    renderer.setClearColor(0, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, .01, 100);
    pivot = new THREE.Group();
    scene.add(pivot);
    ambient = new THREE.HemisphereLight(0x8eabcd, 0x1b1715, .42);
    // Studio sculpture rig: warm key above the selected side; cool bounced fill.
    key = new THREE.DirectionalLight(0xffd5a5, 3.60);
    key.position.set(3.9, 3.5, 2.0);
    key.castShadow = true;
    key.shadow.mapSize.set(window.innerWidth < 760 ? 512 : 1024, window.innerWidth < 760 ? 512 : 1024);
    Object.assign(key.shadow.camera, {left:-.95,right:.95,top:.95,bottom:-.95,near:.1,far:12});
    key.shadow.camera.updateProjectionMatrix(); key.shadow.bias = -.00012; key.shadow.normalBias = .004;
    fill = new THREE.DirectionalLight(0xa6c8ed, .72);
    fill.position.set(-3.2, 1.1, 2.0);
    rim = new THREE.DirectionalLight(0xc8daf1, .40);
    rim.position.set(1.4, 2.1, -3);
    scene.add(ambient, key, fill, rim);
  } catch (e) {
    fail(e); return;
  }

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); lost = true; stop(); fallbackVisible();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false; firstFrame = true; resized = true; invalidate();
  });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width), h = Math.round(rect.height);
    // Quantise GPU buffer allocation, not visible geometry. Camera keeps the
    // exact current aspect and the browser scales the buffer without layout jumps.
    const bw=Math.max(32,Math.ceil(w/64)*64),bh=Math.max(32,Math.ceil(h/64)*64);
    if (w < 2 || h < 2) return false;
    if (resized || bw !== frameWidth || bh !== frameHeight) {
      frameWidth = bw; frameHeight = bh;
      const pixelRatio=Math.min(window.devicePixelRatio || 1,1.5);
      if(renderer.getPixelRatio()!==pixelRatio)renderer.setPixelRatio(pixelRatio);
      renderer.setSize(bw,bh,false);
      resized = false;
    }
    if(camera.aspect!==w/h){camera.aspect=w/h;camera.updateProjectionMatrix()}
    return true;
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    resized = true; invalidate();
  }) : null;
  ro?.observe(host);
  // ResizeObserver does not always fire on a density change alone.
  window.addEventListener('resize', () => { resized = true; invalidate(); });
  if (typeof IntersectionObserver !== 'undefined') {
    new IntersectionObserver(entries => {
      heroVisible = entries[0]?.isIntersecting ?? true;
      if(journeyState?.active)return;
      visible=heroVisible;
      if (visible) { resized = true; invalidate(); } else stop();
    }, {rootMargin:'32px'}).observe(host);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else { resized = true; noteActivity(); }
  });

  function draw(t) {
    raf = 0;
    if (!loaded || lost || failed || !visible || document.hidden) { lastTime = 0; return; }
    if (!resize()) { lastTime = 0; return; }
    const dt = lastTime ? Math.min((t-lastTime)/1000, .05) : 1/60;
    lastTime = t;
    const k = firstFrame || reduced ? 1 : 1 - Math.exp(-10 * dt);
    state.p = lerp(state.p, desired.p, k);
    state.yaw = lerp(state.yaw, desired.yaw, k);
    state.side = lerp(state.side, desired.side, k);
    let settled = Math.abs(state.p-desired.p) < .0004 && Math.abs(state.yaw-desired.yaw) < .003 && Math.abs(state.side-desired.side)<.003;
    if (settled) state = {...desired};
    const cue=journeyState?.active?journeyState:null;
    if(cue){const delta=Math.atan2(Math.sin(cue.yaw-journeyYaw),Math.cos(cue.yaw-journeyYaw));journeyYaw=(journeyYaw??state.yaw)+delta*k;journeyPitch=lerp(journeyPitch??0,cue.pitch,k);settled=settled&&Math.abs(delta)<.003&&Math.abs(journeyPitch-cue.pitch)<.003;}
    // Cursor only adds a small look in free, clear poses.
    const free=(!reduced&&finePointer.matches)?(cue?clamp01(cue.freeLook)*ease(clamp01((cue.alpha-.72)/.18))*(1-ease(clamp01(cue.blur/5))):(!direction?1-ease(clamp01((state.p-.30)/.20)):0)):0;
    const targetYaw=pointerX*Math.PI*12/180*free,targetPitch=-pointerY*Math.PI*3/180*free;
    const pk=firstFrame||reduced?1:1-Math.exp(-4.8*dt);
    pointerYaw=lerp(pointerYaw,targetYaw,pk);pointerPitch=lerp(pointerPitch,targetPitch,pk);
    if(Math.abs(pointerYaw-targetYaw)<.001)pointerYaw=targetYaw;else settled=false;
    if(Math.abs(pointerPitch-targetPitch)<.001)pointerPitch=targetPitch;else settled=false;
    pivot.rotation.y = (cue?journeyYaw:state.yaw)+pointerYaw;
    // Gentle lateral lean, ±1.8° over 7.5 seconds, with a quiet fade-in/out.
    // The regular scroll render always wins; idle rendering is limited to 12fps.
    const elapsed=t-activityAt;
    const idleAge=Math.max(0,elapsed-IDLE_DELAY);
    const swayActive=settled&&canSway()&&elapsed>=IDLE_DELAY&&elapsed<IDLE_DURATION;
    const envelope=swayActive?ease(clamp01(idleAge/1500))*ease(clamp01((IDLE_DURATION-elapsed)/1900)):0;
    const desiredRoll=Math.PI*1.8/180*Math.sin(idleAge*Math.PI*2/7500)*envelope;
    idleRoll=reduced?0:(swayActive?desiredRoll:lerp(idleRoll,0,k));
    if(Math.abs(idleRoll)<.0002&&!swayActive)idleRoll=0;
    pivot.rotation.z=idleRoll;
    const desiredFloat=height*.008*Math.sin(idleAge*Math.PI*2/7500+Math.PI/2)*envelope;
    idleFloat=reduced?0:(swayActive?desiredFloat:lerp(idleFloat,0,k));
    if(!swayActive&&Math.abs(idleFloat)<height*.0002)idleFloat=0;
    pivot.position.y=idleFloat;
    // A non-idle render may ease the previous lean back to neutral, but never
    // prolong a blurred or hidden idle animation.
    if(!swayActive&&(Math.abs(idleRoll)>.0002||Math.abs(idleFloat)>height*.0002)&&canSway())settled=false;
    // Feet gently approach the viewer at the start; fade the pitch out into the portrait.
    pivot.rotation.x = (cue?journeyPitch:(Math.PI / 180) * (-20 + 12 * Math.min(1, Math.abs(state.side))) * (1 - state.p))+pointerPitch;
    // The light follows the same eased hover state as the actual model,
    // from the direction the selected service is displayed.
    const side = Math.max(-1, Math.min(1, state.side));
    const left = Math.max(0, -side), right = Math.max(0, side);
    pivot.scale.setScalar(cue?1:1 + .08 * (left + right));
    // Keep the studio lighting fixed while the Muse rotates and scales.

    // Model is centred at the origin; face is near top +0.40 * model height.
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov * .5));
    const aspect = camera.aspect;
    const mobile = window.innerWidth < 760 || aspect < .85;
    // A generous margin accommodates the cape throughout full-body hover turns.
    const fullVisibleHeight = Math.max(height / (mobile&&!cue?.mode ? .67 : .86), width / Math.max(aspect * .80, .1));
    const closeVisibleHeight = Math.max(height * (mobile ? .46 : .37), height * .32 / Math.max(aspect, .1));
    let viewHeight = lerp(fullVisibleHeight, closeVisibleHeight, state.p);
    let lookY = height * (lerp(mobile?-.14:-.005, mobile ? .35 : .40, state.p));
    if(cue?.mode==="waist"){viewHeight=Math.max(height*.65,width/Math.max(aspect*.85,.2));lookY=height*.24;}else if(cue?.mode==="full"){viewHeight=fullVisibleHeight;lookY=0;}else if(cue?.mode==="portrait"){viewHeight=closeVisibleHeight;lookY=height*.40;}
    if(cue?.mode==="path"){viewHeight=lerp(fullVisibleHeight,closeVisibleHeight,clamp01(cue.framing));lookY=height*cue.centerY;}
    const z = viewHeight / (2*tan) + depth * .5;
    // Both camera and target shift left so the face appears on the right, with
    // minimal horizontal offset on mobile. This does not tilt/change the model.
    let lookX = cue?.mode==="path"?viewHeight*aspect*cue.centerX:cue ? (cue.mode==="portrait"&&!mobile?-viewHeight*aspect*.26:0) : mobile ? 0 : -viewHeight * aspect * .26 * state.p;
    // Centre the visible head-to-waist silhouette rather than the origin/head.
    if(cue?.teamCenter>.01&&silhouette.length){
      pivot.updateMatrix();let minX=Infinity,maxX=-Infinity;
      for(const v of silhouette){projected.copy(v).applyMatrix4(pivot.matrix);const d=z-projected.z;if(d<=.01)continue;const by=(projected.y-lookY)*z/d;if(Math.abs(by)>viewHeight*.56)continue;const bx=projected.x*z/d;minX=Math.min(minX,bx);maxX=Math.max(maxX,bx);}
      if(Number.isFinite(minX)&&Number.isFinite(maxX)){const midpoint=(minX+maxX)/2;lookX+=Math.max(-height*.22,Math.min(height*.22,midpoint))*clamp01(cue.teamCenter);}
    }
    camera.position.set(lookX, lookY, z);
    camera.lookAt(lookX, lookY, 0);
    camera.near = Math.max(.001, z - depth - height * 2);
    camera.far = z + height * 10;
    camera.updateProjectionMatrix();
    try {
      renderer.render(scene, camera);
      if (firstFrame) { rendered(); firstFrame = false; }
    } catch (e) { fail(e); return; }
    if (!settled) invalidate(); else { lastTime = 0; scheduleIdle(t); }
  }

  const loader = new GLTFLoader();
  // Relative to this module, not the current browser URL.
  loader.load(new URL('./assets/muse-face.glb', import.meta.url).href, gltf => {
    try {
      const model = gltf.scene;
      model.updateWorldMatrix(true,true);
      bounds = new THREE.Box3().setFromObject(model);
      if (bounds.isEmpty()) throw new Error('Empty Muse geometry');
      const size = bounds.getSize(new THREE.Vector3());
      height = size.y; width = size.x; depth = size.z;
      if (!Number.isFinite(height) || height < 1e-5) throw new Error('Invalid Muse bounds');
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.sub(center);
      model.traverse(o => {
        if (!o.isMesh) return;
        // The GLB preserves the ivory cloak as a distinct alpha BLEND mesh.
        for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
          if (mat?.color) {mat.color.setRGB(.94, .92, .87);museMaterials.add(mat)}
          o.receiveShadow = true;
          o.castShadow = !mat?.transparent;
          if (mat?.transparent) {
            mat.depthWrite = false;
            o.renderOrder = 1;
          }
        }
      });
      pivot.add(model);
      model.updateWorldMatrix(true,true);
      model.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;const pos=o.geometry.attributes.position,step=Math.max(1,Math.floor(pos.count/1800));for(let i=0;i<pos.count;i+=step){const p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);if(p.y>-height*.08)silhouette.push(p);}});
      loaded = true;
      updateTheme();
      state = {...desired};
      invalidate();
    } catch (e) { fail(e); }
  }, undefined, fail);
}

if (typeof document !== 'undefined') mountMuse();
