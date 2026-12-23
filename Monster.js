var enableRgbTest = false;
var LightingMode = 'Canvas';
var forcedColor = '#ff0000';
export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.3.1'; }
export function Type() { return 'network'; }
export function SubdeviceController() { return true; }
export function Size() { return [1,1]; }
export function DefaultPosition() { return [0,0]; }
export function DefaultScale() { return 1.0; }
const BARS=[{id:'monster-tuya-right',name:'Light Bar Right',light:1},{id:'monster-tuya-left',name:'Light Bar Left',light:2}];
export function DiscoveryService() {
 const disc=this;
 this.Initialize=function(){service.log('[Monster] Phase 3 loaded');for(const b of BARS)disc.Discovered(b);};
 this.Discovered=function(v){if(service.getController(v.id)===undefined)service.addController(new MonsterController(v));};
 this.Update=function(){for(const item of service.controllers){const c=item.obj;if(!c.announced){c.announced=true;service.announceController(c);}}};
}
class MonsterController{constructor(v){this.id=v.id;this.name=v.name;this.light=v.light;this.announced=false;}}
export function ControllableParameters(){return [
 {property:'enableRgbTest',group:'lighting',label:'Enable RGB test (sends to light)',type:'boolean',default:'false'},
 {property:'LightingMode',group:'lighting',label:'Test Color Source',type:'combobox',values:['Canvas','Forced'],default:'Canvas'},
 {property:'forcedColor',group:'lighting',label:'Forced Test Color',type:'color',default:'ff0000'}
];}
let lastAttempt=0;let pending=false;let lastColor='';
let lastDiagnostic=0;
let lastEnabled=false;
function clamp(n){return Math.max(0,Math.min(255,Math.round(Number(n)||0)));}
function hexToRgb(s){const h=String(s||'').replace(/^#/,'');if(!/^[0-9a-fA-F]{6}$/.test(h))return [255,0,0];return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
function canvasColor(){const arr=device.channel('Bar').getColors('Inline');if(!arr||arr.length<3)return null;return [clamp(arr[0]),clamp(arr[1]),clamp(arr[2])];}
export function Initialize(){device.setName(controller.name);device.addChannel('Bar',1);lastAttempt=0;pending=false;lastColor='';device.log('[Monster] Initialized '+controller.name);}
export function Render() {
  const enabled = enableRgbTest === true || enableRgbTest === 1 ||
                  enableRgbTest === '1' || enableRgbTest === 'true';
  const now=Date.now();
  // Log a single state transition, and a heartbeat no more than every 15 seconds.
  if (enabled !== lastEnabled || now-lastDiagnostic >= 15000) {
    device.log('[Monster 3.1] Render ' + controller.name +
      ' enabled=' + enabled + ' raw=' + String(enableRgbTest) +
      ' mode=' + String(LightingMode) + ' pending=' + pending);
    lastEnabled=enabled;
    lastDiagnostic=now;
  }
  if (!enabled) return;
  if (pending || now-lastAttempt<1000) return;
  let rgb;
  try {
    rgb = LightingMode==='Forced' ? hexToRgb(forcedColor) : canvasColor();
  } catch(e) {
    device.log('[Monster 3.1] Color sampling error: '+String(e));
    return;
  }
  if (!rgb) {
    device.log('[Monster 3.1] No canvas color available');
    return;
  }
  const sig=rgb.join(',');
  if (sig===lastColor) return;
  lastAttempt=now;
  pending=true;
  const light=controller.light;
  device.log('[Monster 3.1] POST attempt light='+light+' rgb='+sig);
  let xhr;
  try {
    xhr=new XMLHttpRequest();
    xhr.open('POST','http://127.0.0.1:8765/color',true);
    xhr.setRequestHeader('Content-Type','application/json');
    xhr.timeout=2500;
  } catch(e) {
    pending=false;
    device.log('[Monster 3.1] HTTP setup error: '+String(e));
    return;
  }
  let finished=false;
  function finish(reason) {
    if (finished) return;
    finished=true; pending=false;
    if (xhr.status===202) lastColor=sig;
    device.log('[Monster 3.1] HTTP '+reason+' light='+light+' status='+xhr.status);
  }
  xhr.onreadystatechange=function(){if(xhr.readyState===4) finish('complete');};
  xhr.onerror=function(){finish('error');};
  xhr.ontimeout=function(){finish('timeout');};
  try { xhr.send(JSON.stringify({light:light,rgb:rgb})); }
  catch(e) { pending=false; device.log('[Monster 3.1] HTTP send exception: '+String(e)); }
}
export function Shutdown() { }
