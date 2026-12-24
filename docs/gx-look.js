// The galaxy's two looks, by STYLE (galaxylink.js): 0 glass, ink to silver with one warm light; 1 rose, in colour.
// Everything that differs on the way there is here; the endings have their own modules (gx-glass.js, gx-rose.js).
// Strings and v3() go into shaders. rand() is seeded, so a look's functions must keep calling it in the same order.
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
export const v3=a=>`vec3(${a.map(x=>x.toFixed(4)).join(',')})`

const glass={
 // the story's clock, in seconds: the camera lets go of the meadow, and arrives
 start:2,land:15.5,
 speedAt:t=>smooth(2,6.2,t)*(1-smooth(10,15.5,t)),
 fadeIn:1.4,
 pitch:t=>mix(.16,.46,smooth(.4,3,t))-.16*smooth(3,5,t),
 rush:[70,250],                                 // the speeds between which the view widens
 band:(s,since)=>mix(.50,.24,smooth(.10,.28,s))*(1-.6*smooth(0,3,since)),
 circle:true,                                   // the camera comes close and goes round while the flower is made
 tapFrom:14,starFrom:15.8,lookUp:null,meteors:false,
 // every picture is read as light and shade, then tinted from ink to silver
 light:'vec3 light(vec4 t){vec3 c=t.rgb*t.rgb*2.;float l=dot(c,vec3(.3,.5,.2));return l*mix(vec3(.66,.90,1.22),vec3(1.,1.,1.),smoothstep(.05,.75,l));}',
 starColor:rand=>{const k=rand();return k<.3?[.80,.90,1.15]:[1,1,1.04]},
 starCount:6500,starSize:4,twinkle:'.12',spike:'0.',
 glitter:{power:'12.',gain:'1.6'},
 air:{high:[.012,.018,.028],low:[.050,.062,.076],fall:'9.'},
 streak:{length:'.016',from:'70.',to:'230.',gain:'.55'},
 galaxyBulge:[1,1,1.05],
 galaxyArm:rand=>rand()<.6?[.74,.86,1.06]:[1,1,1.02],
 galaxyTwinkle:'.75',galaxyShow:.55,galaxyHush:.80,
 // from, to (along the path), clouds, deep and lit colour, how far out
 clouds:[
  {a:.055,b:.115,n:46,deep:[.010,.015,.028],lit:[.10,.14,.20],r:[12,60],size:[40,86],air:1},   // the meadow's own thin clouds
  {a:.15,b:.40,n:56,deep:[.002,.004,.008],lit:[.095,.135,.20],r:[58,210],size:[90,215]},
  {a:.37,b:.63,n:62,deep:[.002,.004,.009],lit:[.13,.18,.30],r:[56,210],size:[85,215]},
  {a:.58,b:.80,n:50,deep:[.003,.005,.009],lit:[.26,.30,.36],r:[60,230],size:[100,230]},
  {a:.76,b:.97,n:34,deep:[.002,.004,.008],lit:[.10,.135,.21],r:[95,260],size:[100,220]},
 ],
 cloudTint:[.25,.12,-.1],dustLit:.05,dustDeep:[.002,.003,.006],
 embers:[[.31,[.45,.60,.9]],[.53,[.5,.62,.95]],[.72,[.7,.8,1]]],emberSize:[80,110],
 hills:[[.0125,.019,.030],[.0075,.012,.020],[.004,.0065,.011],[.0016,.0028,.005]],
 trees:{near:[.0012,.0020,.0036],far:[.0055,.0090,.0150],mist:[.012,.018,.027]},
 mist:[.034,.048,.068],
 ground:{far:[.007,.011,.017],haze:[.009,.014,.022]},
 grass:{a:[.022,.034,.044],b:[.042,.056,.074],far:[.007,.011,.018]},
 meadowLife:false,                              // flowers and fireflies
 // the film's grade: what replaces what in the last pass of lamp-film.js
 grade:[
  ['vec3(.86,.96,1.18)','vec3(.94,.99,1.07)'],
  ['vec3(.004,.006,.014)','vec3(.002,.0028,.004)'],
  ['mix(vec3(l2),c,1.18)','mix(vec3(l2),c,1.)'],
  // grain like film stock: in clumps a little larger than a pixel, strongest in the half-tones, 24 times a second
  ['c+=(hash(vUv*uRes+fract(uTime*7.)*91.)-.5)*.035;',`float tick=floor(uTime*24.);vec2 g=vUv*uRes/max(1.,uRes.y/1100.);
   float grain=hash(floor(g)+fract(tick*.137)*91.)*.6+hash(floor(g*.5)+fract(tick*.211)*57.)*.4-.5;
   c+=grain*mix(.050,.115,smoothstep(0.,.35,l2))*(1.-.5*smoothstep(.6,1.,l2));`],
 ],
}

const rose={
 start:5.5,land:36,
 speedAt:t=>smooth(5.5,13,t)*(1-smooth(27,36,t))*(1+.35*smooth(12,17,t)*(1-smooth(19,25,t))),
 fadeIn:2.2,
 pitch:t=>mix(.10,.50,smooth(1.4,5.6,t))-.20*smooth(5.6,8.6,t),
 rush:[30,95],
 band:s=>mix(1,.40,smooth(.10,.28,s))*mix(1,1.25,smooth(.6,.8,s))*mix(1,.5,smooth(.7,.95,s)),
 circle:false,
 tapFrom:33.5,starFrom:36.8,lookUp:[1.5,5.2],meteors:true,
 light:'vec3 light(vec4 t){return t.rgb*t.rgb*2.;}',
 starColor:rand=>{const k=rand();return k<.18?[.62,.76,1.25]:k<.62?[1,1,1.08]:k<.85?[1.15,.98,.78]:[1.3,.78,.5]},
 starCount:15000,starSize:7,twinkle:'.35',spike:'.55',
 glitter:{power:'9.',gain:'3.4'},
 air:{high:[.030,.052,.115],low:[.20,.105,.085],fall:'11.'},
 streak:{length:'.055',from:'12.',to:'55.',gain:'1.'},
 galaxyBulge:[1.3,.92,.6],
 galaxyArm:(rand,r,pink)=>pink?[1.4,.36,.62]:r<.22?[1.2,.9,.66]:rand()<.6?[.62,.80,1.4]:[1,1,1.1],
 galaxyTwinkle:'(.62+.38*sin(uTime*(.6+aK.y*2.)+aK.y*80.))',galaxyShow:1,galaxyHush:.62,
 clouds:[
  {a:.055,b:.115,n:46,deep:[.022,.030,.066],lit:[.20,.24,.40],r:[12,60],size:[40,86],air:1},
  {a:.15,b:.40,n:56,deep:[.006,.020,.060],lit:[.10,.44,.72],r:[58,210],size:[90,215]},
  {a:.37,b:.63,n:62,deep:[.040,.008,.040],lit:[.80,.17,.32],r:[56,210],size:[85,215]},
  {a:.58,b:.80,n:50,deep:[.024,.012,.060],lit:[.82,.40,.23],r:[60,230],size:[100,230]},
  {a:.76,b:.97,n:34,deep:[.008,.014,.050],lit:[.26,.24,.62],r:[95,260],size:[100,220]},
 ],
 cloudTint:[.5,.35,-.5],dustLit:.16,dustDeep:[.012,.007,.014],
 embers:[[.24,[.20,.62,1]],[.31,[.45,.80,1]],[.40,[.70,.35,1]],[.46,[1,.36,.55]],[.53,[1,.52,.50]],[.60,[1,.62,.36]],[.68,[1,.72,.42]],[.76,[.95,.55,.60]],[.84,[.52,.50,1]]],emberSize:[110,170],
 hills:[[.026,.032,.066],[.016,.022,.047],[.0085,.013,.026],[.0036,.006,.012]],
 trees:{near:[.0030,.0050,.0100],far:[.0125,.0185,.0385],mist:[.020,.026,.050]},
 mist:[.052,.066,.125],
 ground:{far:[.016,.024,.042],haze:[.020,.024,.050]},
 grass:{a:[.030,.074,.060],b:[.062,.084,.120],far:[.014,.021,.038]},
 meadowLife:true,
 grade:[],
}
export const LOOKS=[glass,rose]
// The look of this visit. Choose it before importing any other gx- module: they read it as they load.
export let LOOK=null
export const chooseLook=style=>{LOOK=LOOKS[style]}
