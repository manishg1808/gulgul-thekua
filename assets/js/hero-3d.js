/* Page-only capability gate for the 3D story. Three.js, Draco and the models are
   only requested after every check passes; every other path keeps the stills. */
(() => {
  'use strict';
  const story = document.querySelector('[data-story]');
  if (!story || !window.ttcHero3D) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 640px), (pointer: coarse)');
  // Small phones get the static story; tablets & desktop (including split-screen) get full 3D.
  const phone = matchMedia('(max-width: 640px)');
  const info = window.ttcHeroStatus = {mode:'static', reason:'pending', tier:'none'};
  // The pack cards' jar shares the gate, tier and models; it mounts after the story and reports separately.
  const range = document.querySelector('[data-range-sec]');
  const rangeInfo = window.ttcRangeStatus = {mode:'static', reason:'pending'};
  const config = window.ttcHero3D;
  let teardown, rangeDown, loading = false, attempted = false, generation = 0;
  function stop() {teardown?.();teardown=null;rangeDown?.();rangeDown=null;}
  function reason() {
    if (phone.matches) return 'small-screen';
    if (motion.matches) return 'reduced-motion';
    return '';
  }
  // Phones, tablets and 4 GB machines get the lite models, a lower pixel ratio and no shadow map.
  function tier() {
    return small.matches || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) ? 'lite' : 'full';
  }
  const script = url => new Promise((resolve,reject) => {
    const el=document.createElement('script'); el.src=url;el.onload=resolve;el.onerror=reject;document.head.append(el);
  });
  async function start() {
    const why=reason();
    if (why) {info.mode='static';info.reason=why;return;}
    if (loading || attempted) return;
    attempted=true;loading=true;const token=++generation;
    try {
      const probe=document.createElement('canvas'), gl=probe.getContext('webgl2');
      if (!gl) throw Error('webgl2-unavailable');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      info.mode='loading'; info.reason='';info.tier=tier();performance.mark('ttc-hero-load-start');
      if (!window.gsap) await script(config.vendor+'gsap.min.js');
      if (!window.ScrollTrigger) await script(config.vendor+'ScrollTrigger.min.js');
      if (reason() || token!==generation) return;
      info.mode='3d';
      if (range && token===generation && !reason()) {
        // The pack cards' scene mounts once the range section is within two viewports.
        await new Promise(resolve=>{const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();resolve();}},{rootMargin:'200% 0px'});io.observe(range);});
        if (token!==generation || reason()) return;
        try {rangeInfo.tier=info.tier;const {mountRange}=await import(config.rangeModule);rangeDown=await mountRange(range,config,rangeInfo,()=>token===generation && !reason());}
        catch(error) {rangeInfo.mode='static';rangeInfo.reason=String(error.message || error);}
      }
    } catch(error) {info.mode='static';info.reason=String(error.message || error);}
    finally {loading=false;if(reason()){stop();info.mode='static';info.reason=reason();}}
  }
  function change() {
    if (reason()) {generation++;stop();info.mode='static';info.reason=reason();}
    else if (!attempted) start();
  }
  motion.addEventListener('change',change);
  phone.addEventListener('change',change);
  navigator.connection?.addEventListener('change',change);
  const idle=()=>{if(reason()){change();return;} if('requestIdleCallback' in window) requestIdleCallback(start,{timeout:1400});else setTimeout(start,100);};
  if(document.readyState==='complete')idle();else addEventListener('load',idle,{once:true});
})();

