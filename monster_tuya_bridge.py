#!/usr/bin/env python3
"""Monster Tuya bridge v3: local-only, configurable black handling. Python 3.9+."""
import argparse
import colorsys
import json
import logging
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import tinytuya

LOG = logging.getLogger('monster_bridge')
INTERVAL = 0.10  # maximum 10 updates/second per light
RESYNC_INTERVAL = 30.0

def rgb_to_tuya(rgb):
    r,g,b=(v/255.0 for v in rgb)
    h,s,v=colorsys.rgb_to_hsv(r,g,b)
    return f'{round(h*360)%360:04x}{round(s*1000):04x}{max(10,round(v*1000)):04x}'

class Light:
    def __init__(self,label,record,blackout):
        self.label=label
        self.name=record.get('name',label)
        self.id=record['id']; self.key=record['key']
        self.ip=record.get('ip') or 'Auto'
        self.version=float(record.get('version') or 3.3)
        self.blackout=blackout
        self.pending=None; self.last_requested=None; self.last_sent=None
        self.last_error=None; self.sent_count=0; self.last_attempt=0.0
        self.last_success=0.0; self.reconnects=0; self.device=None
        self.power_state=None
        self.lock=threading.Lock(); self.event=threading.Event(); self.running=True
        self.worker=threading.Thread(target=self._loop,daemon=True,name=label)
        self.worker.start()
    def queue(self,rgb):
        with self.lock:
            self.pending=tuple(rgb)
            self.last_requested=tuple(rgb)
        self.event.set()
    def _close(self):
        if self.device is not None:
            try:self.device.close()
            except Exception:pass
            self.device=None
        self.power_state=None
    def _connect(self):
        if self.device is None:
            d=tinytuya.Device(self.id,self.ip,self.key,version=self.version)
            d.set_socketTimeout(2);d.set_socketRetryLimit(1)
            d.set_socketPersistent(True)
            self.device=d;self.reconnects+=1
        return self.device
    def _set(self,dp,value):
        result=self._connect().set_value(dp,value)
        if isinstance(result,dict) and ('Error' in result or 'Err' in result):
            raise RuntimeError(str(result))
    def _send(self,rgb):
        black=rgb==(0,0,0)
        if black and self.blackout=='off':
            if self.power_state is not False:
                self._set(20,False)
                self.power_state=False
            return
        if self.blackout=='off' and self.power_state is not True:
            self._set(20,True)
            self.power_state=True
        self._set(21,'colour')
        self._set(24,rgb_to_tuya(rgb))
    def _loop(self):
        try:
            while self.running:
                self.event.wait(0.5)
                if not self.running:break
                with self.lock:
                    color=self.pending;self.pending=None;self.event.clear()
                    if color is None and self.last_requested is not None and time.monotonic()-self.last_success>=RESYNC_INTERVAL:
                        color=self.last_requested
                if color is None:continue
                delay=INTERVAL-(time.monotonic()-self.last_attempt)
                if delay>0:time.sleep(delay)
                if not self.running:break
                with self.lock:
                    if self.pending is not None:
                        color=self.pending;self.pending=None;self.event.clear()
                if color==self.last_sent and time.monotonic()-self.last_success<RESYNC_INTERVAL:continue
                self.last_attempt=time.monotonic()
                try:
                    self._send(color)
                    with self.lock:
                        self.last_sent=color;self.last_error=None
                        self.sent_count+=1;self.last_success=time.monotonic()
                    LOG.info('Light %s: command sent rgb=%s blackout=%s',self.label,color,self.blackout)
                except Exception as exc:
                    with self.lock:self.last_error=str(exc)
                    LOG.warning('Light %s: command failed: %s',self.label,exc)
                    self._close()
        finally:self._close()
    def summary(self):
        with self.lock:
            return {'name':self.name,'last_rgb':list(self.last_sent) if self.last_sent else None,
                    'requested_rgb':list(self.last_requested) if self.last_requested else None,
                    'sent':self.sent_count,'error':self.last_error,'reconnects':self.reconnects,
                    'blackout':self.blackout,'power_state':self.power_state,
                    'seconds_since_success':round(time.monotonic()-self.last_success,1) if self.last_success else None}

def load_lights(path,names,blackout):
    records=tinytuya.load_devicefile(str(path))
    if not records:raise ValueError('No devices in devices.json')
    records=[r for r in records if r.get('id') and r.get('key')]
    if names:
        selected=[]
        for name in names:
            matches=[r for r in records if r.get('name')==name]
            if len(matches)!=1:raise ValueError(f'Expected one device named {name!r}, found {len(matches)}')
            selected.append(matches[0])
    else:
        if len(records)!=2:raise ValueError('Specify --light1 and --light2 to select the two bars')
        selected=records
    if selected[0]['id']==selected[1]['id']:raise ValueError('Select two different devices')
    return {'1':Light('1',selected[0],blackout),'2':Light('2',selected[1],blackout)}

def make_handler(lights):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,fmt,*args):LOG.info('%s '+fmt,self.client_address[0],*args)
        def reply(self,code,obj):
            raw=json.dumps(obj).encode('utf-8')
            self.send_response(code);self.send_header('Content-Type','application/json')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
        def do_GET(self):
            if self.path=='/health':self.reply(200,{'ok':True,'lights':{k:v.summary() for k,v in lights.items()}})
            else:self.reply(404,{'error':'Not found'})
        def do_POST(self):
            if self.path!='/color':return self.reply(404,{'error':'Not found'})
            try:
                n=int(self.headers.get('Content-Length','-1'))
                if not 0<n<=512:raise ValueError('Invalid body size')
                payload=json.loads(self.rfile.read(n))
                if not isinstance(payload,dict):raise ValueError('Expected JSON object')
                label=str(payload.get('light'))
                if label not in lights:raise ValueError('light must be 1 or 2')
                rgb=payload.get('rgb')
                if not isinstance(rgb,list) or len(rgb)!=3 or any(type(x) is not int or not 0<=x<=255 for x in rgb):
                    raise ValueError('rgb must be three integers from 0 to 255')
                lights[label].queue(rgb)
                self.reply(202,{'queued':True,'light':label,'rgb':rgb})
            except (ValueError,TypeError,json.JSONDecodeError) as exc:self.reply(400,{'error':str(exc)})
    return Handler

def main():
    parser=argparse.ArgumentParser(description='Monster TinyTuya Bridge v3')
    parser.add_argument('--devices',type=Path,default=Path(__file__).with_name('devices.json'))
    parser.add_argument('--light1');parser.add_argument('--light2')
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--blackout',choices=['dim','off'],default='dim',help='dim=minimum HSV brightness; off=Tuya DPS20 power off for black')
    args=parser.parse_args()
    if bool(args.light1)!=bool(args.light2):parser.error('Provide both --light1 and --light2, or neither')
    if not 1024<=args.port<=65535:parser.error('Port must be between 1024 and 65535')
    logging.basicConfig(level=logging.INFO,format='%(asctime)s %(levelname)s %(message)s')
    lights=load_lights(args.devices,[args.light1,args.light2] if args.light1 else None,args.blackout)
    for label,light in lights.items():print(f'Light {label}: {light.name} (address: {light.ip}, Tuya {light.version})')
    server=ThreadingHTTPServer(('127.0.0.1',args.port),make_handler(lights))
    print(f'Bridge v3 ready on 127.0.0.1:{args.port}, blackout={args.blackout}')
    try:server.serve_forever(poll_interval=0.2)
    except KeyboardInterrupt:pass
    finally:
        server.server_close()
        for light in lights.values():light.running=False;light.event.set()
        for light in lights.values():light.worker.join(timeout=5)
if __name__=='__main__':main()
