// Monster Tuya Phase 3.6 - opt-in forced RGB test with diagnostics.
// RGB OFF by default. Only explicitly enabled device sends forced color.
export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.3.6'; }
export function Type() { return 'network'; }
export function SubdeviceController() { return true; }
export function Size() { return [1,1]; }
export function DefaultPosition() { return [0,0]; }
export function DefaultScale() { return 1.0; }
const BARS = [
 {id:'monster-tuya-right', name:'Light Bar Right', light:1},
 {id:'monster-tuya-left', name:'Light Bar Left', light:2}
];
export function ControllableParameters() {
 return [{property:'enableRgbTest',label:'Enable RGB test (OFF by default)',type:'boolean',default:'0'}];
}
const RGB_URL = 'http://127.0.0.1:8765/color';
function isEnabled(value) { return value === true || value === 1 || value === '1' || value === 'true'; }
function sendRgb(light, rgb) {
 try {
  const xhr = new XMLHttpRequest();
  xhr.open('POST', RGB_URL, true);
  xhr.setRequestHeader('Content-Type','application/json');
  xhr.timeout = 2000;
  xhr.send(JSON.stringify({light:light,rgb:rgb}));
 } catch (e) { probe('rgb_error', String(light)); }
}
const ENDPOINT = 'http://127.0.0.1:8766/diagnostic';
function probe(phase, light) {
 try {
  const xhr = new XMLHttpRequest();
  xhr.open('POST', ENDPOINT, true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  xhr.timeout = 2000;
  xhr.send(JSON.stringify({phase:phase, light:light}));
 } catch (e) {
  // Failure to send must not interfere with device discovery or rendering.
 }
}
export function DiscoveryService() {
 const disc=this;
 this.Initialize=function() {
  probe('discovery','service');
  for(const bar of BARS) disc.Discovered(bar);
 };
 this.Discovered=function(v) {
  if(service.getController(v.id)===undefined)
   service.addController(new MonsterController(v));
 };
 this.Update=function() {
  for(const item of service.controllers) {
   const c=item.obj;
   if(!c.announced) { c.announced=true; service.announceController(c); }
  }
 };
}
class MonsterController {
 constructor(v) { this.id=v.id;this.name=v.name;this.light=v.light;this.announced=false; }
}
let lastRenderProbe=0;
let lastRgbSent=0;
let lastEnabled=false;
export function Initialize() {
 device.setName(controller.name);
 device.addChannel('Bar',1);
 lastRenderProbe=0;
 lastRgbSent=0;
 lastEnabled=false;
 probe('initialize',controller.name);
}
export function Render() {
 const now=Date.now();
 const enabled = isEnabled(typeof enableRgbTest === 'undefined' ? false : enableRgbTest);
 if (enabled && (!lastEnabled || now-lastRgbSent >= 1000)) {
  const light=controller.light;
  sendRgb(light, light===1 ? [255,0,0] : [0,0,255]);
  lastRgbSent=now;
 }
 lastEnabled=enabled;
 if(now-lastRenderProbe>=5000) {
  lastRenderProbe=now;
  probe('render',controller.name);
 }
}
export function Shutdown() { probe('shutdown',controller.name); }
