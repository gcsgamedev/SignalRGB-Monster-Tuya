// Monster Tuya Phase 3.2 - read-only runtime diagnostics
// Does not contact bridge or send lighting commands.
export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.3.2'; }
export function Type() { return 'network'; }
export function SubdeviceController() { return true; }
export function Size() { return [1,1]; }
export function DefaultPosition() { return [0,0]; }
export function DefaultScale() { return 1.0; }
const BARS = [
 {id:'monster-tuya-right',name:'Light Bar Right',light:1},
 {id:'monster-tuya-left',name:'Light Bar Left',light:2}
];
export function DiscoveryService() {
 const disc=this;
 this.Initialize=function() {
   service.log('[Monster 3.2] Discovery initialized; no RGB output');
   for (const bar of BARS) disc.Discovered(bar);
 };
 this.Discovered=function(v) {
   if(service.getController(v.id)===undefined) service.addController(new MonsterController(v));
 };
 this.Update=function() {
   for(const item of service.controllers) {
     const c=item.obj;
     if(!c.announced) { c.announced=true; service.announceController(c); }
   }
 };
}
class MonsterController {
 constructor(v) {
  this.id=v.id;this.name=v.name;this.light=v.light;this.announced=false;
  this.diagInitialized=false;this.diagRenderCount=0;
  this.diagLastRender='never';this.diagLastError='none';
  this.diagHttpAttempts=0;this.diagLastHttp='not tested';
 }
}
export function Initialize() {
 controller.diagInitialized=true;
 controller.diagLastError='none';
 try {
  device.setName(controller.name);
  device.addChannel('Bar',1);
  device.log('[Monster 3.2] Initialize '+controller.name);
 } catch(e) {
  controller.diagLastError='Initialize: '+String(e);
 }
}
export function Render() {
 // Absolutely no HTTP, RGB, or device writes in this diagnostic build.
 try {
  controller.diagRenderCount=(controller.diagRenderCount||0)+1;
  if(controller.diagRenderCount===1 || controller.diagRenderCount%30===0)
    controller.diagLastRender=new Date().toLocaleTimeString();
 } catch(e) { controller.diagLastError='Render: '+String(e); }
}
export function Shutdown() {}
