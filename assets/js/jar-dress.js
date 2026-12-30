/* The jar's plastic as it should look on this site: the GLB ships a transmissive PET wall, three.js renders transmission
   against a hard-coded white backdrop whenever the canvas is transparent, so both scenes (the story and the range cards)
   swap it for the same alpha-blended gloss with a warm rim term and a denser heel ring. */
export function dressJar(THREE,jar){
  // The jar plastic ships as a transmissive material, but three.js renders transmission against a hard-coded white
  // backdrop whenever the canvas is transparent, so it reads as milky white over light chapters. Thin PET barely
  // refracts: plain alpha-blended gloss looks right on every ground and skips the transmission pass entirely.
  jar.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];if(!mats.some(m=>m.transmission>0))return;
    mats.forEach(m=>{Object.assign(m,{transmission:0,transparent:true,opacity:.24,depthWrite:false,roughness:.06,envMapIntensity:1.4,needsUpdate:true});
      // A rim term: at grazing angles the wall turns denser and warmer, the way PET edges do, so the silhouette, the base
      // and the shoulder read on a cream ground where a plain white veil disappears.
      m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n\tfloat ttcRim=pow(1.0-saturate(dot(normalize(vNormal),normalize(vViewPosition))),2.6);\n\tgl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.42,0.29,0.18),ttcRim*0.55);\n\tgl_FragColor.a=mix(gl_FragColor.a,0.9,ttcRim);');};});
    o.castShadow=false;o.renderOrder=2;});
  // A PET jar has a thicker heel: a short, denser ring at the foot that reads on any ground, regardless of how the
  // faint wall veil comes out on a given GPU. Radius just outside the wall (40 mm nominal x the node's .806).
  const heel=new THREE.Mesh(new THREE.CylinderGeometry(.0327,.0325,.0045,64,1,true),new THREE.MeshPhysicalMaterial({color:'#b09877',transparent:true,opacity:.6,roughness:.3,depthWrite:false}));heel.name='ttcHeel';
  heel.position.y=.00225;heel.renderOrder=1;jar.add(heel);
}
