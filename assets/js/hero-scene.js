/* The 3D story. Real GLBs, metres, Y-up. One master timeline scrubbed over [data-story];
   scroll state, idle motion and inspection offsets are kept apart so they never fight. */
import {dressJar} from './jar-dress.js';
export async function mountHero(story, config, info, allowed) {
  const [THREE,{GLTFLoader},{DRACOLoader},{RoomEnvironment},{RGBELoader}]=await Promise.all([
    import('./vendor/three.module.min.js'),import('./vendor/GLTFLoader.js'),
    import('./vendor/DRACOLoader.js'),import('./vendor/RoomEnvironment.js'),import('./vendor/RGBELoader.js')]);
  if (!allowed()) return () => {};
  const gsap=window.gsap, ScrollTrigger=window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  const lite=info.tier==='lite';
  const canvas=story.querySelector('[data-hero-canvas]'), stage=story.querySelector('[data-story-stage]');
  const controls=story.querySelector('[data-hero-controls]');
  const events=new AbortController(), {signal}=events;
  let disposed=false, frame=0, inView=true, dirty=true, dragging=false, lastX=0, pointerId;
  let lastScroll=performance.now(), revealPlayed=false, revealTween, dragTween, timeline, observer, resizeObserver, idleOn=false;
  // Declared before any async work: the HDR environment can resolve mid-load and request a render.
  // No inspect hold any more: the closed jar turns on its own and rolls into chai time.
  const parked=()=>false;
  const dpr=Math.min(devicePixelRatio,lite?1.25:2);
  // Transparent canvas: the stage paints the backdrop, so the wordmark can sit behind the product.
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,premultipliedAlpha:true,antialias:!lite||dpr<1.5,powerPreference:'high-performance'});renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping=THREE.AgXToneMapping;renderer.toneMappingExposure=.9;
  renderer.shadowMap.enabled=!lite;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  // The chapter grounds come from the page's own colour tokens (home-v2.css), so the fog matches the CSS exactly.
  const tok=(n,f)=>{const v=getComputedStyle(story.closest('.ttc-home')||story).getPropertyValue(n).trim();return v||f;};
  const COL={cream:tok('--ttc-cream','#fdf6ec'),alt:tok('--ttc-alt','#f5ecd7'),deep:tok('--ttc-deep','#3d2314')};
  const scene=new THREE.Scene();scene.background=null;scene.fog=new THREE.Fog(COL.deep,.85,2.2);
  const camera=new THREE.PerspectiveCamera(29,1,.005,4);
  // The same Poly Haven studio HDRI the Blender renders use, so reflections on the gold lid, the plastic and the oily crust match
  // the approved images. RoomEnvironment is only the fallback while it loads or if it fails.
  const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();let env=pmrem.fromScene(room,.04);room.dispose();
  scene.environment=env.texture;scene.environmentIntensity=.32;
  // 512x256 lights a 16 cm jar's reflections indistinguishably from 768 at under half the bytes; phones take 256.
  const hdr=new RGBELoader().loadAsync(config.models+'env/'+(lite?'studio_small_09_256.hdr':'studio_small_09_512.hdr')).then(tex=>{if(disposed){tex.dispose();return;}const e=pmrem.fromEquirectangular(tex);tex.dispose();env.dispose();env=e;scene.environment=e.texture;scene.environmentIntensity=.25;scene.environmentRotation.set(0,2.4,0);requestRender();}).catch(()=>{}).finally(()=>pmrem.dispose());
  // Tuned against the Blender renders: a strong key raking from the left (their warm window) over a quiet environment,
  // so the pressed ridges and crumb chips shade instead of flattening under omnidirectional light.
  const key=new THREE.DirectionalLight('#ffd7a0',4.0);key.position.set(-.45,.25,.22);key.castShadow=!lite;
  key.shadow.mapSize.set(lite?1024:2048,lite?1024:2048);Object.assign(key.shadow.camera,{left:-.3,right:.3,top:.4,bottom:-.2,near:.01,far:2});key.shadow.bias=-.00003;scene.add(key);
  const fill=new THREE.DirectionalLight('#fff2d9',.25);fill.position.set(.3,.15,.3);scene.add(fill);
  const sweep=new THREE.DirectionalLight('#ffe6bf',0);sweep.position.set(-.3,.25,.3);scene.add(sweep);
  let contact;
  if(lite){
    // No shadow map on the lite tier: a soft radial sprite stands in for the jar's contact shadow.
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,4,64,64,64);
    grad.addColorStop(0,'rgba(60,35,20,.28)');grad.addColorStop(1,'rgba(60,35,20,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);
    contact=new THREE.Mesh(new THREE.PlaneGeometry(.16,.16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false}));
  } else {
    contact=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.ShadowMaterial({color:'#65422c',opacity:.12}));contact.receiveShadow=true;
  }
  contact.rotation.x=-Math.PI/2;contact.position.y=-.0008;scene.add(contact);
  const product=new THREE.Group();scene.add(product);
  const state={jarX:0,jarY:0,jarIn:0,jarYaw:-.22,jarScale:1,cookieX:.15,cookieY:.16,cookieZ:0,cookieRX:.08,cookieRY:-.25,cookieRZ:-.12,cookieScale:1.85,cookieT:0,lidX:0,lidY:.40,lidSpin:-1.2,camZ:.65,lookY:.115,dragYaw:0};
  const idle={y:0,yaw:0};
  // The batch: the hero plus five clones fall into the jar one by one, each landing on the exact transform of a
  // packed piece Blender settled (the top six instances are hidden at load), so nothing clips the plastic.
  // packUnit: the packed piece's native length over the hero's shown length (52 mm), so a landing scale is expressed
  // in the packed piece's terms whatever units the hero GLB was modelled in.
  const BATCH=6,slots=[],clones=[],batch=new THREE.Group();let unit=1,packUnit=1;const Z=new THREE.Vector3(0,0,1);
  // Palmo-style feel: pointer parallax and hover are lerped per frame (rate 3/s), the arrival is a one-shot tween.
  const pointer={x:0,y:0,tx:0,ty:0},hover={v:0,tv:0};
  // The loader and the hand-over. While the page is loading, the thekua is the loader: it flies in from far behind the
  // stage, edge-on and tumbling, to hang large in the middle and keep turning; once the whole scene is ready it glides
  // from there into the hero pose while the page appears around it (home-v2.js listens for ttc:arrive).
  const loading=document.documentElement.classList.contains('ttc-loading');
  const FAR={x:.16,y:-.06,z:-1.3,rx:1.4,ry:-3.8,rz:.5,s:1};
  const pose={...FAR};let phase='far';const fine=matchMedia('(pointer: fine)').matches;let lastTick=performance.now();Object.defineProperty(info,'liveDragYaw',{get:()=>state.dragYaw,configurable:true});Object.defineProperty(info,'dragActive',{get:()=>!!dragTween&&dragTween.isActive(),configurable:true});
  info.revealCount=0;
  const draco=new DRACOLoader();draco.setDecoderPath(config.models+'draco/');draco.setDecoderConfig({type:'wasm'});draco.setWorkerLimit(2);
  const loader=new GLTFLoader().setDRACOLoader(draco);
  function dispose() {
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);events.abort();observer?.disconnect();resizeObserver?.disconnect();
    gsap.ticker.remove(idleTick);mm.revert();timeline?.scrollTrigger?.kill();timeline?.kill();revealTween?.kill();dragTween?.kill();
    document.documentElement.classList.remove('ttc-story3d');canvas.hidden=true;if(controls)controls.hidden=true;
    canvas.classList.remove('is-interactive','is-grabbing');canvas.removeAttribute('tabindex');canvas.removeAttribute('role');canvas.removeAttribute('aria-label');
    draco.dispose();const geometries=new Set(),materials=new Set(),textures=new Set();
    scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
    geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());env.dispose();renderer.dispose();
    info.parked=false;
  }
  const mm=gsap.matchMedia();
  let jar,cookie,lid;
  // The drop keeps chapter 2's camera and ground. drop.lob is how high the hero rises over the mouth before it goes in,
  // drop.top the height (product space) the rest of the batch waits at, just above the frame; the lid waits at lidY .40.
  const DESKTOP={init:{jarX:0,jarY:0,jarIn:0,jarYaw:-.22,jarScale:1,cookieX:.16,cookieY:.135,cookieZ:0,cookieRX:.12,cookieRY:-.28,cookieRZ:-.06,cookieScale:1.65,cookieT:0,lidX:0,lidY:.40,lidSpin:-1.2,camZ:.65,lookY:.115,dragYaw:0},
    made:{y:.095,s:1.7},drop:{lob:.20,top:.30},word:{s:1.12,lookY:.085,camZ:.55}};
  const MOBILE={init:{jarX:0,jarY:0,jarIn:0,jarYaw:-.22,jarScale:.8,cookieX:0,cookieY:.144,cookieZ:0,cookieRX:.05,cookieRY:-.08,cookieRZ:-.04,cookieScale:.85,cookieT:0,lidX:0,lidY:.40,lidSpin:-1.2,camZ:.70,lookY:.03,dragYaw:0},
    made:{y:.122,s:1.0},drop:{lob:.19,top:.25},word:{s:.64,lookY:.06,camZ:.66}};
  const files=lite?['jar_lite.glb','thekua_lite.glb']:['jar_final.glb','thekua_final.glb'];
  Object.assign(state,(matchMedia('(max-width: 640px)').matches?MOBILE:DESKTOP).init);
  // The thekua wears the photograph itself, which is already lit. Shading it again under the key made every lump a pale,
  // sheeny highlight and AgX greyed the caramel out, so the photo shows mostly as emission (its own light) with a little
  // lit diffuse for turn and tilt, and it bypasses tone mapping so the photo's colours come through as photographed.
  const prelit=m=>{if(!/sculpt|jar_food/.test(m.name)||!m.map)return;m.emissive.set(0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=.58;m.color.setScalar(.28);m.envMapIntensity=.3;m.toneMapped=false;m.needsUpdate=true;};
  const prepMesh=o=>{if(!o.isMesh||o===contact)return;const mats=Array.isArray(o.material)?o.material:[o.material];
    o.castShadow=!lite&&!o.userData.noShadow&&!mats.some(m=>m.transmission>0);o.receiveShadow=!lite;
    mats.forEach(m=>{if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());});};
  // The thekua comes first and is shown as soon as it is in; the jar is only needed from chapter 3 and loads behind it.
  try {
    const food=(await loader.loadAsync(config.models+files[1]+(config.v||''))).scene;
    cookie=new THREE.Group();cookie.add(food);product.add(cookie);
    const box=new THREE.Box3().setFromObject(food,true),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    food.position.sub(center);unit=.052/Math.max(size.x,size.y);food.scale.setScalar(unit);food.position.multiplyScalar(unit);
    cookie.traverse(prepMesh);cookie.traverse(o=>{if(o.isMesh)prelit(o.material);});
    // Airborne thekuas would throw stray shadows across the floor, so none of the batch casts; the jar's label, lid and
    // packed contents carry its shadow.
    cookie.traverse(o=>{if(o.isMesh)o.castShadow=false;});
    product.add(batch);
    info.assets=files;info.threeRevision=THREE.REVISION;Object.defineProperty(info,'debug',{value:{scene,key,fill,renderer,camera,product,cookie,batch,slots,requestRender:()=>requestRender()},enumerable:false,configurable:true});
    if(!allowed()){dispose();return dispose;}
  } catch(error) {dispose();throw error;}
  async function loadJar(){
    const gltf=await loader.loadAsync(config.models+files[0]+(config.v||''));if(disposed)return;
    jar=gltf.scene;product.add(jar);
    const cap=jar.getObjectByName('Gold_lid_and_embossed_top') || jar.children.find(o=>/gold.*lid/i.test(o.name));
    if(!cap)throw Error('Expected embossed lid node missing');
    lid=new THREE.Group();jar.add(lid);jar.updateMatrixWorld(true);lid.attach(cap);
    // The lid never casts a shadow: its cap bulging out of the jar's shadow on the floor read as a second shadow.
    cap.traverse(o=>{if(o.isMesh){o.castShadow=false;o.userData.noShadow=true;}});
    // The six falling real meshes replace the six uppermost packed pieces; their settled transforms become the landing slots.
    // The packed mesh lies face +Y, the hero group faces +Z, so each slot's rotation is prefixed with a -90 degree X turn.
    const toFlat=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
    jar.traverse(o=>{if(!o.isInstancedMesh)return;const m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(),all=[];
      o.geometry.computeBoundingBox();const pb=o.geometry.boundingBox.getSize(new THREE.Vector3());packUnit=Math.max(pb.x,pb.y,pb.z)/.052;
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.decompose(p,q,s);all.push({i,p:p.clone(),qLand:q.clone().multiply(toFlat),s:s.x});}
      all.sort((a,b)=>a.p.y-b.p.y).slice(-BATCH).forEach(t=>{o.setMatrixAt(t.i,new THREE.Matrix4().makeScale(0,0,0));slots.push(t);});
      o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();
    });
    slots.sort((a,b)=>a.p.y-b.p.y);if(slots.length<BATCH)throw Error('Expected '+BATCH+' packed pieces in the jar');
    jar.traverse(prepMesh);jar.traverse(o=>{if(o.isMesh||o.isInstancedMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(prelit);});
    dressJar(THREE,jar);
    // Clones share the hero's geometry and materials: five more draw calls, no extra downloads.
    slots.slice(1).forEach(slot=>{const obj=cookie.clone();batch.add(obj);clones.push({obj,slot,x:0,y:0,z:0,s:1,rz:0,t:0});});
    mm.add('(max-width: 640px)',()=>{build(MOBILE);});
    mm.add('(min-width: 641px)',()=>{build(DESKTOP);});
    await renderer.compileAsync(scene,camera);if(disposed)return;
    info.mode='3d';info.readyMs=performance.now();performance.mark('ttc-hero-ready');performance.measure('ttc-hero-load','ttc-hero-load-start','ttc-hero-ready');
    requestRender();ScrollTrigger.refresh();
  }
  function requestRender(){dirty=true;if(!frame&&!disposed)frame=requestAnimationFrame(render);}
  function eligible(){return parked() && inView && !document.hidden && performance.now()-lastScroll>220;}
  function cancelDrag(){dragging=false;canvas.classList.remove('is-grabbing');if(pointerId!==undefined&&canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);pointerId=undefined;}
  function syncControls(){const active=eligible();if(controls)controls.hidden=!active;canvas.classList.toggle('is-interactive',active);canvas.tabIndex=active?0:-1;info.parked=active;}
  function apply(){
    const p=timeline?timeline.progress():0;
    if(phase!=='done'){
      // Loader and hand-over: the thekua follows its own pose; the jar (if in yet) stays below the frame.
      product.position.set(state.jarX,0,0);product.rotation.set(0,state.jarYaw,0);product.scale.setScalar(1);
      if(jar){jar.visible=false;batch.visible=false;}
      cookie.visible=false;
      cookie.position.set(pose.x,pose.y,pose.z);cookie.rotation.set(pose.rx,pose.ry,pose.rz);cookie.scale.setScalar(pose.s);
      camera.position.set(0,.18,state.camZ);camera.lookAt(0,state.lookY,0);info.progress=0;return;
    }
    jar.visible=batch.visible=p>JARIN;
    cookie.visible=p>COOKIESHOW;
    const hv=p>JAR?hover.v:0;
    // The parked float moves the whole product so the pieces inside bob with the jar.
    product.position.set(state.jarX,p>JAR?idle.y:0,0);product.rotation.set(-.06*hv+pointer.y*.09,state.jarYaw+state.dragYaw+(p>JAR?idle.yaw:0)+hv*.18+pointer.x*.12,0);product.scale.setScalar(state.jarScale*(1+.035*hv));
    cookie.position.set(state.cookieX,state.cookieY+(p<HERO?idle.y:0),state.cookieZ);cookie.rotation.set(state.cookieRX+(p<HERO?pointer.y*.10:0),state.cookieRY+(p<HERO?idle.yaw+pointer.x*.14:0),state.cookieRZ);cookie.scale.setScalar(state.cookieScale);
    if(state.cookieT>0)cookie.quaternion.slerp(slots[0].qLand,state.cookieT);
    for(const c of clones){c.obj.visible=c.on>0;c.obj.position.set(c.x,c.y,c.z);c.obj.scale.setScalar(c.s);c.obj.quaternion.setFromAxisAngle(Z,c.rz);if(c.t>0)c.obj.quaternion.slerp(c.slot.qLand,c.t);}
    // The entrance: the whole jar grows up from its footprint on the floor, turning as it comes, so it is never clipped,
    // never see-through, and its shadow stays under it.
    const grow=Math.max(.001,state.jarIn);jar.scale.setScalar(grow);jar.position.y=state.jarY;jar.rotation.y=(1-grow)*-2.2;
    // The waiting lid keeps its world height while the jar is still growing, so it never peeks into the frame early.
    lid.position.set(state.lidX,state.lidY/grow,0);lid.rotation.y=state.lidSpin;
    if(lite){contact.position.x=state.jarX;contact.scale.setScalar(state.jarScale);contact.visible=jar.visible;}
    camera.position.set(0,.18,state.camZ);camera.lookAt(0,state.lookY,0);
    info.progress=p;info.dragYaw=state.dragYaw;info.jarYaw=state.jarYaw;info.lidLift=state.lidY;info.cookieY=state.cookieY;info.sweepIntensity=sweep.intensity;
  }
  // Time-based idle float, only while resting inside a chapter hold; scroll zeroes it.
  function idleTick(time){
    if(disposed||!inView||document.hidden)return;
    const now=performance.now(),dt=Math.min((now-lastTick)/1000,.12);lastTick=now;const k=Math.min(1,3*dt);
    if(Math.abs(pointer.tx-pointer.x)>.004||Math.abs(pointer.ty-pointer.y)>.004||Math.abs(hover.tv-hover.v)>.004){pointer.x+=(pointer.tx-pointer.x)*k;pointer.y+=(pointer.ty-pointer.y)*k;hover.v+=(hover.tv-hover.v)*Math.min(1,5*dt);requestRender();}
    else if(pointer.x!==pointer.tx||hover.v!==hover.tv){pointer.x=pointer.tx;pointer.y=pointer.ty;hover.v=hover.tv;requestRender();}
    if(phase==='hold'){pose.ry+=dt*.75;pose.rx=.06+Math.sin(time*.9)*.08;requestRender();return;}
    if(dragging||phase!=='done')return;
    const p=timeline?.progress()??0,resting=performance.now()-lastScroll>400&&p<42/STORY;
    if(!resting){if(idleOn){idleOn=false;gsap.to(idle,{y:0,yaw:0,duration:.5,ease:'sine.out',onUpdate:requestRender});}return;}
    idleOn=true;idle.y=Math.sin(time*1.1)*.004;idle.yaw=Math.sin(time*.7)*.09;requestRender();
  }
  gsap.ticker.add(idleTick);
  function reveal(){
    if(revealPlayed||!eligible())return;revealPlayed=true;info.revealCount++;
    revealTween=gsap.timeline({onUpdate:requestRender});
    revealTween.fromTo(sweep.position,{x:-.30},{x:.32,duration:1.45,ease:'sine.inOut'},0)
      .to(sweep,{intensity:1.5,duration:.55,ease:'sine.out'},0)
      .to(sweep,{intensity:0,duration:.9,ease:'sine.inOut'},.55);
  }
  function render(){
    frame=0;if(disposed)return;
    syncControls();if(!inView||document.hidden)return;
    reveal();
    if(dirty&&cookie){dirty=false;apply();renderer.render(scene,camera);info.renderCount=(info.renderCount||0)+1;}
    if(performance.now()-lastScroll<350||dragging)frame=requestAnimationFrame(render);
  }
  canvas.hidden=false;document.documentElement.classList.add('ttc-story3d');
  function fit(){const r=stage.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
  fit();
  // Chapter fractions follow the CSS heights 100/220/300/180 svh.
  const fog=scene.fog.color;
  // Progress gates for apply()/idle, in svh of scroll: the thekua is the pointer's while it is the hero, the jar once closed.
  // Progress gates (set per layout in build(), from the chapters' real heights): the thekua is the pointer's while it is
  // the hero, the jar once closed, and the jar shows from just before it starts rising.
  let STORY=480,HERO=90/480,JAR=365/480,JARIN=40/480,COOKIESHOW=25/480;
  function build(L){
    timeline?.scrollTrigger?.kill();timeline?.kill();
    Object.assign(state,L.init);fog.set(COL.deep);
    // Beats are placed in svh of scroll relative to a chapter's start, read from the chapters' real heights (they differ
    // per breakpoint in CSS), so A('drop',-71.5) is the same moment on every layout.
    const vh=innerHeight/100,START={};let acc=0;story.querySelectorAll('[data-chapter]').forEach(ch=>{START[ch.dataset.chapter]=acc;acc+=ch.offsetHeight/vh;});
    const SCROLL=Math.max(1,story.offsetHeight/vh-100),A=(ch,svh)=>(START[ch]+svh)/SCROLL,F=svh=>svh/SCROLL;
    STORY=SCROLL;HERO=A('hero',90);JAR=A('drop',65);JARIN=A('hero',40);COOKIESHOW=0.002;
    // Clones wait just above the frame, staggered in height, face-on and slightly swung, already at their landing size.
    clones.forEach((c,i)=>Object.assign(c,{x:c.slot.p.x+(i%2?.02:-.02),y:L.drop.top+.025*i,z:c.slot.p.z,s:c.slot.s*packUnit,rz:(i%3-1)*.5,t:0,on:0}));
    const V=6.2*480/SCROLL; // fall speed in metres per unit of progress (set for a 630svh scroll): the higher a piece waits, the longer it takes
    const c=x=>new THREE.Color(x);
    // One fall over dur: a steady drop (scrubbed, so constant speed keeps it in frame) drifting to the slot, face-on until
    // the last third when it tips into its settled pose, then a small bounce and settle 1 mm proud of the packed piece.
    const fall=(o,k,slot,at,dur)=>timeline
      .to(o,{[k.x]:slot.p.x,[k.z]:slot.p.z,[k.s]:slot.s*packUnit,duration:dur,ease:'sine.inOut'},at)
      .to(o,{[k.t]:1,duration:dur*.35,ease:'sine.inOut'},at+dur*.65)
      .to(o,{[k.y]:slot.p.y+.001,duration:dur,ease:'none'},at)
      .to(o,{[k.y]:slot.p.y+.005,duration:F(5.6),ease:'sine.out'},at+dur)
      .to(o,{[k.y]:slot.p.y+.001,duration:F(5.6),ease:'sine.inOut'},at+dur+F(5.6));
    const CLONE={x:'x',y:'y',z:'z',s:'s',t:'t'},TAU=Math.PI*2;
    // Where a true-size hero must sit to look exactly like the chapter-2 pose: the same point on the view ray at 1/scale
    // of the distance, expressed in the yawed product frame.
    const cam=new THREE.Vector3(0,.18,L.init.camZ),close=new THREE.Vector3(0,L.made.y,0).sub(cam).divideScalar(L.made.s).add(cam).applyAxisAngle(new THREE.Vector3(0,1,0),-L.init.jarYaw);
    // lazy:false â a rebuilt timeline is jumped straight to the current scroll (reload part-way down, breakpoint change), and
    // lazily captured start values then let an earlier .set() win over the tween that follows it on the same properties.
    timeline=gsap.timeline({defaults:{ease:'sine.inOut',lazy:false},onUpdate:requestRender,scrollTrigger:{
      trigger:story,start:'top top',end:'bottom bottom',scrub:.5,
      onUpdate(){lastScroll=performance.now();cancelDrag();if(Math.abs(state.dragYaw)>1e-4&&!(dragTween?.isActive()&&dragTween.vars.dragYaw===0)){dragTween?.kill();dragTween=gsap.to(state,{dragYaw:0,duration:.45,ease:'power3.out',onUpdate:requestRender});}syncControls();requestRender();}
    }});
    // Desktop, in svh from the story top: hero 0-100, made 100-250 (its copy leaves ~180), drop 250-550 (fill, close, turn),
    // chai time 550-730. Every beat below is anchored to its chapter's start so other layouts only change chapter heights.
    timeline
      // hero -> how our thekua is made: 3D thekua emerges from the right side, glides to centre, fog shifts to alt, jar rises
      .to(state,{cookieX:0,cookieY:L.made.y,cookieScale:L.made.s,cookieRY:0,cookieRX:0,cookieRZ:0,duration:F(48),ease:'power2.inOut'},A('hero',15))
      .to(fog,{r:c(COL.alt).r,g:c(COL.alt).g,b:c(COL.alt).b,duration:F(45)},A('hero',30))
      .set(state,{cookieX:close.x,cookieY:close.y,cookieZ:close.z,cookieScale:1},A('drop',-22))
      .fromTo(state,{jarIn:0},{jarIn:1,duration:F(52),ease:'sine.out',immediateRender:false},A('drop',-32))
      .fromTo(state,{cookieX:close.x,cookieZ:close.z,cookieScale:1},{cookieX:slots[0].p.x,cookieZ:slots[0].p.z,cookieScale:slots[0].s*packUnit,duration:F(52),ease:'sine.inOut',immediateRender:false},A('drop',-22))
      .fromTo(state,{cookieY:close.y},{cookieY:L.drop.lob,duration:F(28),ease:'sine.out',immediateRender:false},A('drop',-22))
      .to(state,{cookieY:slots[0].p.y+.001,duration:F(24),ease:'power1.in'},A('drop',6))
      .to(state,{cookieT:1,duration:F(18),ease:'sine.inOut'},A('drop',12))
      .to(state,{cookieY:slots[0].p.y+.005,duration:F(5.6),ease:'sine.out'},A('drop',30))
      .to(state,{cookieY:slots[0].p.y+.001,duration:F(5.6),ease:'sine.inOut'},A('drop',35.6));
    clones.forEach((pc,i)=>{timeline.set(pc,{on:1},A('drop',8+3.5*i));fall(pc,CLONE,pc.slot,A('drop',9+3.5*i),(pc.y-pc.slot.p.y)/V);});
    timeline
      .to(state,{lidY:0,duration:F(28),ease:'power3.out'},A('drop',52))
      .to(state,{lidSpin:0,duration:F(35),ease:'power2.out'},A('drop',52))
      .to(state,{jarYaw:L.init.jarYaw+TAU,duration:A('word',3)-A('drop',88),ease:'none'},A('drop',88))
      .to(state,{jarScale:L.word.s,lookY:L.word.lookY,camZ:L.word.camZ,duration:F(105),ease:'power2.inOut'},A('word',-102))
      .to(fog,{r:c(COL.cream).r,g:c(COL.cream).g,b:c(COL.cream).b,duration:F(56)},A('word',-74))
      .to({}, {duration:Math.max(.001,1-A('word',3))},A('word',3));
    requestRender();ScrollTrigger.refresh();
    // A page opened part-way down must show that state at once, not catch up from the top over the scrub time.
    timeline.scrollTrigger.getTween()?.progress(1);requestRender();
  }
  // Decorative: every word the scene illustrates is real text in the chapters beside it.
  canvas.setAttribute('aria-hidden','true');
  function turn(amount){info.lastTurn={amount,eligible:eligible(),parked:parked(),inView,hidden:document.hidden,sinceScroll:performance.now()-lastScroll,from:state.dragYaw};if(!eligible())return;dragTween?.kill();dragTween=gsap.to(state,{dragYaw:state.dragYaw+amount,duration:.5,ease:'power3.out',onUpdate:requestRender});}
  controls?.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>turn(Number(button.dataset.heroTurn)*.4),{signal}));
  canvas.addEventListener('keydown',e=>{info.lastKey={key:e.key,eligible:eligible(),parked:parked(),inView,hidden:document.hidden,sinceScroll:performance.now()-lastScroll};if(!eligible()||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();turn(e.key==='ArrowLeft'?-.4:.4);},{signal});
  canvas.addEventListener('pointerdown',e=>{if(!eligible()||e.button!==0)return;dragTween?.kill();dragging=true;lastX=e.clientX;pointerId=e.pointerId;canvas.setPointerCapture(e.pointerId);canvas.classList.add('is-grabbing');requestRender();},{signal});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;if(!parked()){cancelDrag();return;}state.dragYaw+=(e.clientX-lastX)*.009;lastX=e.clientX;requestRender();},{signal});
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,cancelDrag,{signal}));
  addEventListener('wheel',()=>{lastScroll=performance.now();cancelDrag();requestRender();},{passive:true,signal});
  if(fine){
    // Parallax follows the pointer across the whole viewport; hover on the parked jar tilts and lifts it a touch.
    addEventListener('pointermove',e=>{if(!inView||dragging)return;pointer.tx=(e.clientX/innerWidth-.5)*2;pointer.ty=(e.clientY/innerHeight-.5)*2;hover.tv=eligible()&&e.target===canvas?1:0;},{passive:true,signal});
    canvas.addEventListener('pointerleave',()=>{hover.tv=0;},{signal});
    document.addEventListener('pointerleave',()=>{pointer.tx=0;pointer.ty=0;hover.tv=0;},{signal});
  }
  addEventListener('touchmove',()=>{if(!dragging){lastScroll=performance.now();requestRender();}},{passive:true,signal});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();dispose();info.mode='static';info.reason='context-lost';},{signal});
  observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;syncControls();if(!inView){cancelDrag();revealTween?.pause();}else{revealTween?.resume();requestRender();}},{threshold:.05});observer.observe(stage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelDrag();revealTween?.pause();}else{revealTween?.resume();requestRender();}},{signal});
  resizeObserver=new ResizeObserver(()=>{if(disposed)return;fit();requestRender();});resizeObserver.observe(stage);
  try { await renderer.compileAsync(scene,camera); } catch(error) { dispose();throw error; }
  if(disposed||!allowed()){dispose();return dispose;}
  const heroPose=()=>({x:state.cookieX,y:state.cookieY,z:state.cookieZ,rx:state.cookieRX,ry:state.cookieRY,rz:state.cookieRZ,s:state.cookieScale});
  const handOver=()=>{
    // From wherever it is to the hero pose, finishing the turn it is on rather than unwinding it.
    const h=heroPose();h.ry=h.ry+Math.PI*2*Math.ceil((pose.ry-h.ry)/(Math.PI*2));
    info.arrival='landing';document.dispatchEvent(new CustomEvent('ttc:arrive'));phase='over';
    gsap.to(pose,{...h,duration:1.4,ease:'power3.inOut',onUpdate:requestRender,onComplete(){phase='done';info.arrival='done';requestRender();}});
  };
  if(loading){
    // Loader: fly in from far to the middle of the frame, large, then keep turning until the scene is ready.
    const LOADER={x:0,y:state.lookY+.005,z:0,rx:.06,ry:0,rz:0,s:matchMedia('(max-width: 1024px)').matches?1.6:2.6};
    info.arrival='playing';requestRender();
    gsap.to(pose,{...LOADER,duration:1.8,ease:'power3.out',onUpdate:requestRender,onComplete(){phase='hold';}});
  } else {
    // Repeat visit: a quiet settle into place from just behind.
    Object.assign(pose,heroPose(),{z:-.08,ry:state.cookieRY-.55,s:state.cookieScale*.92});
    gsap.to(pose,{...heroPose(),duration:1.1,ease:'power3.out',onUpdate:requestRender,onComplete(){phase='done';requestRender();}});
  }
  info.whenJar=loadJar().then(()=>{if(disposed)return;if(loading){const go=()=>handOver();if(phase==='hold')go();else{const wait=setInterval(()=>{if(disposed){clearInterval(wait);return;}if(phase==='hold'){clearInterval(wait);go();}},60);}}})
    .catch(error=>{dispose();info.mode='static';info.reason=String(error.message||error);});
  return dispose;
}

