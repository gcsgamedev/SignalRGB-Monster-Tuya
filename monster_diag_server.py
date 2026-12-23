#!/usr/bin/env python3
"""Read-only SignalRGB lifecycle receiver. Listens ONLY on 127.0.0.1:8766."""
import json
import threading
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

counts = {}
lock = threading.Lock()

class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def respond(self, code, obj):
        body = json.dumps(obj).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.respond(200, {'ok': True})

    def do_GET(self):
        if self.path != '/health':
            return self.respond(404, {'error': 'not found'})
        with lock:
            snapshot = dict(counts)
        self.respond(200, {'ok': True, 'events': snapshot})

    def do_POST(self):
        if self.path != '/diagnostic':
            return self.respond(404, {'error': 'not found'})
        try:
            n = int(self.headers.get('Content-Length', '0'))
            if not 0 < n <= 1024:
                return self.respond(413, {'error': 'invalid payload size'})
            data = json.loads(self.rfile.read(n))
            phase = str(data.get('phase', 'unknown'))[:32]
            light = str(data.get('light', 'unknown'))[:48]
            if phase not in ('discovery', 'initialize', 'render', 'shutdown', 'rgb_error'):
                return self.respond(400, {'error': 'unknown phase'})
            stamp = datetime.now().astimezone().isoformat(timespec='seconds')
            key = f'{light}: {phase}'
            with lock:
                counts[key] = counts.get(key, 0) + 1
                total = counts[key]
            print(f'{stamp} | {key} | received={total}', flush=True)
            self.respond(200, {'ok': True})
        except (ValueError, TypeError, json.JSONDecodeError):
            self.respond(400, {'error': 'bad json'})

if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 8766), Handler)
    print('Monster diagnostic receiver on http://127.0.0.1:8766 (Ctrl+C to stop)', flush=True)
    print('No Tuya keys, no RGB commands, no connection to lights.', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
