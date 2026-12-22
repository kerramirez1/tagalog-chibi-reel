#!/usr/bin/env python3
"""Headless capture for hugh-glass-v9. Deterministic: window.renderFrame(frame).

Usage:
  render.py stills <outdir> <t1> <t2> ... [--size 1080x1920]
  render.py video  <out.mp4> <startFrame> <endFrame> [--size 1080x1920]
Frames are rendered in-page and captured in order (JPEG q92 for video,
PNG for stills), then piped to ffmpeg. No Date/random in capture path.

Chromium resolution (first hit wins):
  1. $CHROMIUM_PATH (or legacy $CHROME_PATH)
  2. PATH: chromium, chromium-browser, google-chrome, google-chrome-stable
  3. Playwright's bundled build under ~/.cache/ms-playwright/
  4. legacy local-VM path, then /opt/meta-chromium/chrome
Capture backend: Playwright if importable, otherwise raw CDP over a
stdlib WebSocket client (no pip dependency). Force with
RENDER_BACKEND=playwright|cdp.
Env: AA (default 1), SHADOW (default 1), LOCKCAM, FPS (60), FRAME_STEP (1), VF.
"""
import base64
import functools
import glob
import hashlib
import http.server
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AA = os.environ.get("AA", "1")


def find_chromium():
    for env in ("CHROMIUM_PATH", "CHROME_PATH"):
        p = os.environ.get(env)
        if p:
            if os.path.isfile(p) and os.access(p, os.X_OK):
                return p
            sys.exit(f"{env}={p} is not an executable file")
    for name in ("chromium", "chromium-browser", "google-chrome",
                 "google-chrome-stable", "chrome", "headless_shell"):
        p = shutil.which(name)
        if p:
            return p
    pats = [os.path.expanduser("~/.cache/ms-playwright/**/chrome"),
            os.path.expanduser("~/.cache/ms-playwright/**/headless_shell")]
    for pat in pats:
        hits = sorted(p for p in glob.glob(pat, recursive=True)
                      if os.access(p, os.X_OK))
        if hits:
            return hits[-1]
    for p in ("/home/hatch/workspace/clipshort/alkemade-src/tmp/chromium/chrome-linux/chrome",
              "/opt/meta-chromium/chrome", "/usr/bin/chromium",
              "/usr/bin/chromium-browser", "/usr/bin/google-chrome"):
        if os.path.isfile(p) and os.access(p, os.X_OK):
            return p
    return None  # Playwright may still know its own bundled build


CHROME = find_chromium()

_server = None
def serve():
    global _server
    if _server is None:
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        handler = functools.partial(Quiet, directory=ROOT)
        _server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
        threading.Thread(target=_server.serve_forever, daemon=True).start()
    return _server.server_address[1]


def page_url(w, h):
    return (f"http://127.0.0.1:{serve()}/index.html?render&width={w}&height={h}"
            f"&aa={AA}&shadow={os.environ.get('SHADOW', '1')}"
            f"{'&lockcam' if os.environ.get('LOCKCAM') else ''}")


CHROME_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader",
               "--no-sandbox", "--disable-dev-shm-usage"]


# ---------------------------------------------------------------- CDP backend
class _WS:
    """Minimal RFC6455 client: enough for CDP (text frames, fragmentation)."""
    def __init__(self, url):
        hostport, _, path = url[5:].partition('/')
        host, _, port = hostport.partition(':')
        self.sock = socket.create_connection((host, int(port)), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall((
            f"GET /{path} HTTP/1.1\r\nHost: {hostport}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n").encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise ConnectionError("websocket handshake closed")
            buf += chunk
        head, self.buf = buf.split(b"\r\n\r\n", 1)
        if b" 101" not in head.split(b"\r\n", 1)[0]:
            raise ConnectionError(f"websocket handshake failed: {head[:200]!r}")

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise ConnectionError("websocket closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, text):
        data = text.encode()
        mask = os.urandom(4)
        n = len(data)
        hdr = bytearray([0x81])
        if n < 126:
            hdr.append(0x80 | n)
        elif n < 65536:
            hdr += bytes([0x80 | 126]) + struct.pack(">H", n)
        else:
            hdr += bytes([0x80 | 127]) + struct.pack(">Q", n)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
        self.sock.sendall(bytes(hdr) + mask + masked)

    def recv(self):
        payload = b""
        while True:
            b0, b1 = self._read(2)
            fin, op = b0 & 0x80, b0 & 0x0F
            n = b1 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._read(8))[0]
            if b1 & 0x80:
                mask = self._read(4)
                data = bytes(b ^ mask[i % 4] for i, b in enumerate(self._read(n)))
            else:
                data = self._read(n)
            if op == 0x9:  # ping -> pong
                self.sock.sendall(bytes([0x8A, 0x80]) + os.urandom(4))
                continue
            if op == 0x8:
                raise ConnectionError("websocket close frame")
            payload += data
            if fin:
                return payload.decode()


class CDPPage:
    def __init__(self, w, h):
        if not CHROME:
            sys.exit("no Chromium found: set CHROMIUM_PATH or install "
                     "chromium / playwright")
        print(f"chromium: {CHROME} (backend=cdp)", flush=True)
        self.tmp = tempfile.mkdtemp(prefix="hugh-glass-chrome-")
        s = socket.socket(); s.bind(('127.0.0.1', 0))
        port = s.getsockname()[1]; s.close()
        self.proc = subprocess.Popen(
            [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
             f"--remote-debugging-port={port}", "--remote-allow-origins=*",
             f"--user-data-dir={self.tmp}", f"--window-size={w},{h}"]
            + CHROME_ARGS + ["about:blank"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        ws_url = None
        deadline = time.time() + 60
        while time.time() < deadline:
            try:
                with urllib.request.urlopen(
                        f"http://127.0.0.1:{port}/json/list", timeout=2) as r:
                    targets = json.load(r)
                page = next((t for t in targets if t.get("type") == "page"), None)
                if page:
                    ws_url = page["webSocketDebuggerUrl"]
                    break
            except Exception:
                time.sleep(0.25)
        if not ws_url:
            self.close()
            sys.exit("chromium did not expose a CDP page target")
        self.ws = _WS(ws_url)
        self._id = 0
        self.errors = []
        self.call("Page.enable")
        self.call("Runtime.enable")
        self.call("Emulation.setDeviceMetricsOverride",
                  {"width": w, "height": h, "deviceScaleFactor": 1, "mobile": False})
        self.call("Page.navigate", {"url": page_url(w, h)})
        deadline = time.time() + 180
        while time.time() < deadline:
            if self.evaluate("!!(window.app && window.renderFrame)"):
                break
            time.sleep(0.25)
        else:
            self.close()
            sys.exit("page never exposed window.app/renderFrame")
        time.sleep(0.6)
        print("THREE.REVISION", self.evaluate("window.THREE.REVISION"), flush=True)

    def call(self, method, params=None):
        self._id += 1
        mid = self._id
        self.ws.send(json.dumps({"id": mid, "method": method,
                                 "params": params or {}}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("method") == "Runtime.exceptionThrown":
                d = msg["params"]["exceptionDetails"]
                self.errors.append(str(d.get("exception", {}).get(
                    "description", d.get("text", "exception"))))
            if msg.get("id") == mid:
                if "error" in msg:
                    raise RuntimeError(f"CDP {method}: {msg['error']}")
                return msg.get("result", {})

    def evaluate(self, expr):
        r = self.call("Runtime.evaluate",
                      {"expression": expr, "returnByValue": True})
        if "exceptionDetails" in r:
            d = r["exceptionDetails"]
            raise RuntimeError("page JS: " + str(
                d.get("exception", {}).get("description", d.get("text"))))
        return r["result"].get("value")

    def screenshot(self, w, h, fmt, quality=None):
        params = {"format": fmt, "fromSurface": True,
                  "clip": {"x": 0, "y": 0, "width": w, "height": h, "scale": 1}}
        if quality is not None:
            params["quality"] = quality
        return base64.b64decode(self.call("Page.captureScreenshot", params)["data"])

    def close(self):
        try:
            self.proc.terminate()
            self.proc.wait(timeout=10)
        except Exception:
            try:
                self.proc.kill()
            except Exception:
                pass
        shutil.rmtree(self.tmp, ignore_errors=True)


# ----------------------------------------------------------- Playwright backend
class PlaywrightPage:
    def __init__(self, w, h):
        from playwright.sync_api import sync_playwright
        self._pw = sync_playwright().start()
        kw = {"headless": True, "args": CHROME_ARGS}
        if CHROME:
            kw["executable_path"] = CHROME
        print(f"chromium: {CHROME or '(playwright bundled)'} "
              "(backend=playwright)", flush=True)
        self.browser = self._pw.chromium.launch(**kw)
        self.page = self.browser.new_page(viewport={"width": w, "height": h})
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("console", lambda m: self.errors.append(m.text)
                     if m.type == "error" else None)
        self.page.goto(page_url(w, h), timeout=180000)
        self.page.wait_for_function(
            "() => !!(window.app && window.renderFrame)", timeout=180000)
        self.page.wait_for_timeout(600)
        print("THREE.REVISION",
              self.page.evaluate("() => window.THREE.REVISION"), flush=True)
        self._cdp = self.page.context.new_cdp_session(self.page)

    def evaluate(self, expr):
        return self.page.evaluate(expr)

    def screenshot(self, w, h, fmt, quality=None):
        params = {"format": fmt, "fromSurface": True,
                  "clip": {"x": 0, "y": 0, "width": w, "height": h, "scale": 1}}
        if quality is not None:
            params["quality"] = quality
        return base64.b64decode(
            self._cdp.send("Page.captureScreenshot", params)["data"])

    def close(self):
        self.browser.close()
        self._pw.stop()


def open_page(w, h):
    backend = os.environ.get("RENDER_BACKEND", "").lower()
    if backend == "cdp":
        return CDPPage(w, h)
    if backend == "playwright":
        return PlaywrightPage(w, h)
    try:
        import playwright  # noqa: F401
    except ImportError:
        return CDPPage(w, h)
    return PlaywrightPage(w, h)


def stills(outdir, times, w, h):
    os.makedirs(outdir, exist_ok=True)
    page = open_page(w, h)
    try:
        for t in times:
            t0 = time.time()
            page.evaluate(f"window.app.drawAt({t!r}, true)")
            path = os.path.join(outdir, f"f_{t:06.2f}.png")
            with open(path, "wb") as f:
                f.write(page.screenshot(w, h, "png"))
            print(f"still t={t} -> {path} ({time.time()-t0:.2f}s)", flush=True)
        print("errors:", page.errors[:5])
    finally:
        page.close()


def video(out, start_frame, end_frame, w, h, fps=int(os.environ.get('FPS', '60'))):
    step = int(os.environ.get('FRAME_STEP', '1'))
    total = (end_frame - start_frame) // step + 1
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error",
         "-f", "image2pipe", "-framerate", str(fps), "-i", "-",
         "-vf", os.environ.get("VF", "null"),
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", str(fps),
         "-crf", "17", "-preset", "medium", "-movflags", "+faststart", out],
        stdin=subprocess.PIPE)
    done = 0
    t_start = time.time()
    page = open_page(w, h)
    try:
        for frame in range(start_frame, end_frame + 1, step):
            page.evaluate(f"window.renderFrame({frame})")
            ff.stdin.write(page.screenshot(w, h, "jpeg", quality=92))
            done += 1
            if done % 20 == 0 or done == total:
                el = time.time() - t_start
                print(f"frames {done}/{total} elapsed {el:.1f}s "
                      f"({done/max(el,0.01):.2f} fps capture)", flush=True)
        print("errors:", page.errors[:5])
    finally:
        page.close()
    ff.stdin.close()
    ff.wait()
    print("wrote", out, "rc", ff.returncode)
    if ff.returncode:
        sys.exit(ff.returncode)


if __name__ == "__main__":
    args = sys.argv[1:]
    w, h = 1080, 1920
    if "--size" in args:
        i = args.index("--size")
        w, h = (int(x) for x in args[i + 1].split("x"))
        del args[i:i + 2]
    if not args:
        sys.exit(__doc__)
    if args[0] == "stills":
        stills(args[1], [float(x) for x in args[2:]], w, h)
    elif args[0] == "video":
        video(args[1], int(args[2]), int(args[3]), w, h)
    else:
        sys.exit(__doc__)
