"""Opens the site in the browser from this PC (games and 3D models do not run from file://). Run: preview.bat or python tools/preview.py"""
import functools
import http.server
import webbrowser
from pathlib import Path


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows may map .js to text/plain, and browsers then refuse module scripts (the 3D viewer)
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # always show the latest edit
        super().end_headers()


site = Path(__file__).resolve().parent.parent / "site"
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=site))  # 0: any free port
url = f"http://127.0.0.1:{server.server_port}/"
print(f"{url}\nClose this window to stop.", flush=True)
webbrowser.open(url)
server.serve_forever()
