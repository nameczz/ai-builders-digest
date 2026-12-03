"""Serve the static hub locally. The two independently hosted apps use their live routes."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

PUBLIC = Path(__file__).resolve().parents[1] / "public"


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        if path.strip("/").split("/", 1)[0] in {"forest-math", "training"}:
            self.send_response(307)
            self.send_header("Location", "https://www.sanyoumu.dev" + self.path)
            self.end_headers()
            return None
        if path.rstrip("/") == "/demo":
            self.path = "/demo.html"
        return super().send_head()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "3000"))
    handler = partial(Preview, directory=str(PUBLIC))
    with ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        print(f"http://127.0.0.1:{port}", flush=True)
        server.serve_forever()
