// Monster Tuya Phase 4.2: diagnostic canvas synchronization, RGB OFF by default.
export function Name(){return 'Monster Tuya';}
export function Publisher(){return 'Community';}
export function Version(){return '0.4.2';}
export function Type(){return 'network';}
export function SubdeviceController(){return true;}
export function Size(){return [1,1];}
export function DefaultPosition(){return [0,0];}
export function DefaultScale(){return 1.0;}
export function ControllableParameters(){return [
 {property:'enableRgbTest',label:'Enable RGB output (OFF by default)',type:'boolean',default:'0'},
 {property:'colorMode',label:'Color source',type:'combobox',values:['Forced','Canvas'],default:'Forced'}
];}
const BARS=[{id:'monster-tuya-right',name:'Light Bar Right',light:1},{id:'monster-tuya-left',name:'Light Bar Left',light:2}];
const DIAG_URL='http://127.0.0.1:8766/diagnostic';
const RGB_URL='http://127.0.0.1:8765/color';
function post(url,data){
 try {const x=new XMLHttpRequest();x.open('POST',url,true);x.setRequestHeader('Content-Type','application/json');x.timeout=2000;x.send(JSON.stringify(data));}catch(e){}
}
function probe(phase,light){post(DIAG_URL,{phase:phase,light:light});}
export function DiscoveryService(){
 const disc=this;
 this.Initialize=function(){probe('discovery','service');for(const bar of BARS)disc.Discovered(bar);};
 this.Discovered=function(v){if(service.getController(v.id)===undefined)service.addController(new MonsterController(v));};
 this.Update=function(){for(const item of service.controllers){const c=item.obj;if(!c.announced){c.announced=true;service.announceController(c);}}};
}
class MonsterController{constructor(v){this.id=v.id;this.name=v.name;this.light=v.light;this.announced=false;}}
let lastRenderProbe=0,lastRgbAttempt=0,lastRgb=null,lastEnabled=false,lastDiagnostic=0;
function enabled(v){return v===true||v===1||v==='1'||v==='true';}
function validRgb(v){return Array.isArray(v)&&v.length===3&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=255);}
export function Initialize(){
 device.setName(controller.name);
 device.addChannel('Bar',1);
 lastRenderProbe=0;lastRgbAttempt=0;lastRgb=null;lastEnabled=false;lastDiagnostic=0;
 probe('initialize',controller.name);
}
function sampleColors(){
 const result={canvas_rgb:null,component_rgb:null,channel_led_count:null,component_names:null,canvas_error:null,component_error:null};
 try{const v=device.color(0,0);if(validRgb(v))result.canvas_rgb=v.slice();else result.canvas_error='Invalid canvas RGB';}
 catch(e){result.canvas_error=String(e);}
 try{
  const ch=device.channel('Bar');
  if(!ch){result.component_error='Bar channel missing';return result;}
  result.channel_led_count=ch.LedCount();
  try{result.component_names=ch.getComponentNames();}catch(e){}
  if(result.channel_led_count<1){result.component_error='No component LEDs';return result;}
  const data=ch.getColors('Seperate');
  const rgb=[data[0][0],data[1][0],data[2][0]];
  if(validRgb(rgb))result.component_rgb=rgb;
  else result.component_error='Invalid component RGB';
 }catch(e){result.component_error=String(e);}
 return result;
}
export function Render(){
 const now=Date.now();
 if(now-lastRenderProbe>=5000){lastRenderProbe=now;probe('render',controller.name);}
 const on=enabled(typeof enableRgbTest==='undefined'?false:enableRgbTest);
 const mode=typeof colorMode==='undefined'?'Forced':colorMode;
 // Diagnostic samples are deliberately limited to once per second per light.
 const diagnose=now-lastDiagnostic>=1000;
 if(!on && !diagnose){lastEnabled=false;lastRgb=null;return;}
 const samples=sampleColors();
 let rgb=controller.light===1?[255,0,0]:[0,0,255];
 if(mode==='Canvas')rgb=samples.component_rgb;
 let attempted=false;
 let reason='';
 if(!on){lastEnabled=false;lastRgb=null;reason='RGB disabled';}
 else if(!validRgb(rgb)){reason='No valid selected RGB';}
 else if(lastEnabled && now-lastRgbAttempt<100){reason='Rate limited';}
 else{
  lastEnabled=true;
  lastRgbAttempt=now;
  if(lastRgb&&rgb.every((v,i)=>v===lastRgb[i]))reason='Unchanged RGB';
  else{
   post(RGB_URL,{light:controller.light,rgb:rgb});
   lastRgb=rgb.slice();
   attempted=true;
   reason='HTTP POST attempted (not delivery confirmed)';
  }
 }
 if(diagnose){
  lastDiagnostic=now;
  post(DIAG_URL,{
   phase:'phase4.2',timestamp_ms:now,light:controller.light,controller:controller.name,
   enabled:on,mode:mode,channel_led_count:samples.channel_led_count,
   component_names:samples.component_names,canvas_rgb:samples.canvas_rgb,
   component_rgb:samples.component_rgb,selected_rgb:validRgb(rgb)?rgb:null,
   last_posted_rgb:lastRgb,post_attempted:attempted,reason:reason,
   canvas_error:samples.canvas_error,component_error:samples.component_error
  });
 }
}
export function Shutdown(){probe('shutdown',controller.name);}
