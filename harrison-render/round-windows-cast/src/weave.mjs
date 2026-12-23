const detailFunctions = `
float grain(vec3 p){
  p=fract(p*vec3(.19311,.12491,.15391));
  p+=dot(p,p.zyx+21.313);
  return fract((p.x+p.y)*p.z);
}
float fibreNoise(vec2 p){
  vec2 k=floor(p);
  vec2 t=fract(p);
  t=t*t*(3.-2.*t);
  float sw=grain(vec3(k,1.));
  float se=grain(vec3(k+vec2(1,0),1.));
  float nw=grain(vec3(k+vec2(0,1),1.));
  float ne=grain(vec3(k+vec2(1,1),1.));
  return mix(mix(sw,se,t.x),mix(nw,ne,t.x),t.y);
}
float pulp(vec2 p){
  mat2 twist=mat2(.7648,-.6442,.6442,.7648);
  float total=0.;
  float strength=.57;
  for(int j=0;j<4;j++){
    total+=strength*fibreNoise(p);
    strength*=.5;
    p=twist*p*2.07;
  }
  return total;
}
float thread(float coordinate){
  float band=.5+.5*cos(6.2831853*coordinate);
  float amount=1.-smoothstep(.22,.5,fwidth(coordinate));
  return mix(.5,band,amount);
}
`;
const wovenWool = `
  vec2 xy=fibrePosition.xy;
  vec2 warp=mat2(.78,.626,-.626,.78)*xy;
  float bend=fibreNoise(xy*vec2(9.,3.));
  float crossing=thread(warp.x*56.+bend*.4);
  float running=thread(warp.y*55.);
  float fuzz=grain(floor(fibrePosition*361.));
  float twill=thread((warp.x+warp.y)*13.+bend*.05);
  float seams=smoothstep(.28,.48,abs(xy.x));
  float shade=.904+.062*crossing+.052*running;
  shade+=.047*fuzz+.034*twill-.114*seams;
  diffuseColor.rgb*=shade;
  totalEmissiveRadiance*=shade;
`;
const grainLeather = `
  vec2 xy=fibrePosition.xy;
  float blotch=pulp(xy*vec2(13.,21.));
  float pebble=fibreNoise(xy*154.);
  float pores=grain(floor(fibrePosition*316.));
  float crease=thread(36.*xy.y+blotch*1.8);
  float wear=smoothstep(.64,.83,blotch);
  float shade=.867+.101*blotch+.054*pebble+.057*pores;
  shade+=.031*crease;
  vec3 pigment=vec3(.174,.105,.028)*wear;
  diffuseColor.rgb=diffuseColor.rgb*shade+pigment*.22;
  totalEmissiveRadiance=totalEmissiveRadiance*shade+pigment*.133;
`;
const jacquard = `
  vec2 xy=fibrePosition.xy;
  float slope=xy.x+xy.y*.343;
  float pattern=thread(8.*slope);
  float crossStitch=thread((xy.y-xy.x)*86.);
  float fleck=grain(floor(fibrePosition*421.));
  float wash=pulp(xy*6.);
  float tone=.847+.061*pattern+.056*crossStitch+.088*wash+.061*fleck;
  diffuseColor.rgb*=tone;
  totalEmissiveRadiance*=tone;
`;
const recipes = { uniform: wovenWool, hide: grainLeather, cap: jacquard };
export function detail(m, recipe) {
  if (!Object.hasOwn(recipes, recipe)) throw Error('Unknown finish ' + recipe);
  const material = m.material.clone();
  const scale = m.scale.clone();
  material.customProgramCacheKey = () => 'surface-' + recipe;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.objectUnits = { value: scale };
    shader.vertexShader =
      `
     uniform vec3 objectUnits;
     varying vec3 fibrePosition;
   ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfibrePosition=position*objectUnits;',
      );
    shader.fragmentShader =
      'varying vec3 fibrePosition;\n' +
      detailFunctions +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' + recipes[recipe],
      );
  };
  m.material = material;
  return m;
}
