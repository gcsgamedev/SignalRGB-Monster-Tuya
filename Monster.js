// Monster Tuya - registration-only SignalRGB network add-on (phase 2)
// Based on the DiscoveryService/controller pattern in user-provided Tapo.js.
// Does not contact the bridge or send any lighting commands.
export function Name() { return 'Monster Tuya'; }
export function Publisher() { return 'Community'; }
export function Version() { return '0.2.0'; }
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
    service.log('[Monster] Registration-only mode. No bridge or RGB traffic.');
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
export function Initialize() {
  device.setName(controller.name);
  device.addChannel('Bar',1);
  device.log('[Monster] Registered '+controller.name+' (RGB disabled)');
}
export function Render() { /* intentionally no RGB output */ }
export function Shutdown() { /* leave physical lights unchanged */ }
