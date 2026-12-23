// Monster Tuya Phase 3.4 - diagnostic-only HTTP lifecycle probes.
// Does not contact TinyTuya bridge (8765), or send RGB commands.
export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.3.4'; }
export function Type() { return 'network'; }
export function SubdeviceController() { return true; }
export function Size() { return [1,1]; }
export function DefaultPosition() { return [0,0]; }
export function DefaultScale() { return 1.0; }
const BARS = [
 {id:'monster-tuya-right', name:'Light Bar Right', light:1},
 {id:'monster-tuya-left', name:'Light Bar Left', light:2}
];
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
export function Initialize() {
 device.setName(controller.name);
 device.addChannel('Bar',1);
 lastRenderProbe=0;
 probe('initialize',controller.name);
}
export function Render() {
 const now=Date.now();
 if(now-lastRenderProbe>=5000) {
  lastRenderProbe=now;
  probe('render',controller.name);
 }
}
export function Shutdown() { probe('shutdown',controller.name); }
