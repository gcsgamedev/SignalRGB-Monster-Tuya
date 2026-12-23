// Monster Tuya Phase 3.5 - diagnostic lifecycle + RGB scaffold (HARD DISABLED).
// RGB output is hard-disabled. No calls to bridge port 8765.
export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.3.5'; }
export function Type() { return 'network'; }
export function SubdeviceController() { return true; }
export function Size() { return [1,1]; }
export function DefaultPosition() { return [0,0]; }
export function DefaultScale() { return 1.0; }
const BARS = [
 {id:'monster-tuya-right', name:'Light Bar Right', light:1},
 {id:'monster-tuya-left', name:'Light Bar Left', light:2}
];
const RGB_OUTPUT_ENABLED = false; // Safety lock. No UI setting can override this.
const RGB_BRIDGE_URL = 'http://127.0.0.1:8765/color'; // Reference only; never used.
const RGB_TEST_COLORS = {1:[255,0,0], 2:[0,0,255]}; // Future forced-color tests.
const RGB_MIN_INTERVAL_MS = 1000; // Future per-light rate limit.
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
let lastRgbAttempt=0;
// Intentionally no RGB POST implementation in this safety-locked build.
function maybeSendRgb() {
 if (!RGB_OUTPUT_ENABLED) return;
 // Reserved for an explicitly enabled and reviewed future build.
}
export function Initialize() {
 device.setName(controller.name);
 device.addChannel('Bar',1);
 lastRenderProbe=0;
 lastRgbAttempt=0;
 probe('initialize',controller.name);
}
export function Render() {
 maybeSendRgb();
 const now=Date.now();
 if(now-lastRenderProbe>=5000) {
  lastRenderProbe=now;
  probe('render',controller.name);
 }
}
export function Shutdown() { probe('shutdown',controller.name); }
