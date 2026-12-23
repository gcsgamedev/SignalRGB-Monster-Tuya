// Monster Tuya Phase 3.3 - device lifecycle diagnostics only
// No HTTP, no RGB writes, no changes to TinyTuya bridge.
export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.3.3'; }
export function Type() { return 'network'; }
export function SubdeviceController() { return true; }
export function Size() { return [1,1]; }
export function DefaultPosition() { return [0,0]; }
export function DefaultScale() { return 1.0; }
const BARS=[
 {id:'monster-tuya-right',name:'Light Bar Right',light:1},
 {id:'monster-tuya-left',name:'Light Bar Left',light:2}
];
export function DiscoveryService() {
 const disc=this;
 this.Initialize=function(){
  service.log('[Monster 3.3] DiscoveryService.Initialize ENTER');
  for(const bar of BARS) disc.Discovered(bar);
  service.log('[Monster 3.3] DiscoveryService.Initialize EXIT');
 };
 this.Discovered=function(v){
  if(service.getController(v.id)===undefined){
   service.log('[Monster 3.3] Register '+v.name);
   service.addController(new MonsterController(v));
  }
 };
 this.Update=function(){
  for(const item of service.controllers){
   const c=item.obj;
   if(!c.announced){
    c.announced=true;
    service.log('[Monster 3.3] Announce '+c.name);
    service.announceController(c);
   }
  }
 };
}
class MonsterController {
 constructor(v){this.id=v.id;this.name=v.name;this.light=v.light;this.announced=false;}
}
let renderCount=0;
let lastHeartbeat=0;
export function Initialize(){
 device.log('[Monster 3.3] DEVICE Initialize ENTER '+controller.name);
 try {
  device.setName(controller.name);
  device.addChannel('Bar',1);
  device.log('[Monster 3.3] DEVICE Initialize EXIT '+controller.name);
 } catch(e){device.log('[Monster 3.3] DEVICE Initialize ERROR '+String(e));}
 renderCount=0;lastHeartbeat=0;
}
export function Render(){
 try {
  renderCount++;
  const now=Date.now();
  if(renderCount===1 || now-lastHeartbeat>=10000){
   lastHeartbeat=now;
   device.log('[Monster 3.3] RENDER heartbeat '+controller.name+' count='+renderCount);
  }
 } catch(e){device.log('[Monster 3.3] RENDER ERROR '+String(e));}
}
export function Shutdown(){device.log('[Monster 3.3] DEVICE Shutdown '+controller.name);}
