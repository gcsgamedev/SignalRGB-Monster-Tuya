// Monster Tuya SignalRGB - Phase 3 controlled RGB test v0.3.0
// Local bridge: http://127.0.0.1:8765/color
// Safety: disabled by default on EACH device; max 1 update/sec per device.
var enableRgbTest = false;
var LightingMode = 'Canvas';
var forcedColor = 'ff0000';

export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.3.0'; }
export function Type() { return 'network'; }
export function SubdeviceController() { return true; }
export function Size() { return [1,1]; }
export function DefaultPosition() { return [0,0]; }
export function DefaultScale() { return 1.0; }

const BARS = [
  { id:'monster-tuya-right', name:'Light Bar Right', light:1 },
  { id:'monster-tuya-left', name:'Light Bar Left', light:2 }
];

export function DiscoveryService() {
  const disc=this;
  this.Initialize=function() {
    service.log('[Monster] Phase 3 loaded. RGB tests disabled by default.');
    for (const bar of BARS) disc.Discovered(bar);
  };
  this.Discovered=function(value) {
    if (service.getController(value.id) === undefined) {
      service.addController(new MonsterController(value));
    }
  };
  this.Update=function() {
    for (const item of service.controllers) {
      const c=item.obj;
      if (!c.announced) {
        c.announced=true;
        service.log('[Monster] Announcing '+c.name);
        service.announceController(c);
      }
    }
  };
}
class MonsterController {
  constructor(value) {
    this.id=value.id;
    this.name=value.name;
    this.light=value.light;
    this.announced=false;
  }
}

export function ControllableParameters() {
  return [
    {property:'enableRgbTest', group:'lighting', label:'Enable RGB test (sends to light)',
     type:'boolean', default:'false'},
    {property:'LightingMode', group:'lighting', label:'Test Color Source',
     type:'combobox', values:['Canvas','Forced'], default:'Canvas'},
    {property:'forcedColor', group:'lighting', label:'Forced Test Color',
     type:'color', default:'ff0000'}
  ];
}

let lastAttempt=0;
let pending=false;
let lastColor='';
function clamp(n) { return Math.max(0,Math.min(255,Math.round(Number(n)||0))); }
function hexToRgb(s) {
  const h=String(s||'').replace(/^#/,'');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return [255,0,0];
  return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
}
function canvasColor() {
  const arr=device.channel('Bar').getColors('Inline');
  if (!arr || arr.length<3) return null;
  return [clamp(arr[0]),clamp(arr[1]),clamp(arr[2])];
}
export function Initialize() {
  device.setName(controller.name);
  device.addChannel('Bar',1);
  lastAttempt=0; pending=false; lastColor='';
  device.log('[Monster] '+controller.name+' initialized. RGB output opt-in.');
}
export function Render() {
  // Strict opt-in: false/undefined/'false'/0 are all disabled.
  if (enableRgbTest !== true && enableRgbTest !== 'true' && enableRgbTest !== 1) return;
  const now=Date.now();
  if (pending || now-lastAttempt<1000) return;
  const rgb=LightingMode==='Forced' ? hexToRgb(forcedColor) : canvasColor();
  if (!rgb) return;
  const sig=rgb.join(',');
  if (sig===lastColor) return;
  lastAttempt=now;
  pending=true;
  const xhr=new XMLHttpRequest();
  xhr.open('POST','http://127.0.0.1:8765/color',true);
  xhr.setRequestHeader('Content-Type','application/json');
  xhr.timeout=2500;
  let finished=false;
  function finish() {
    if (finished) return;
    finished=true; pending=false;
    if (xhr.status===202) lastColor=sig;
    else device.log('[Monster] Light '+controller.light+' bridge HTTP '+xhr.status);
  }
  xhr.onreadystatechange=function(){if(xhr.readyState===4) finish();};
  xhr.onerror=finish;
  xhr.ontimeout=finish;
  try { xhr.send(JSON.stringify({light:controller.light,rgb:rgb})); }
  catch(e) { pending=false; device.log('[Monster] Send failed: '+e); }
}
export function Shutdown() { /* Never change lights on exit. */ }
