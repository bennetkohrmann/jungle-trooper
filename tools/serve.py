"""Kleiner Testserver ohne Browser-Cache: python tools/serve.py [Port] (Standard 8123), serviert den Ordner Handyspiele."""
import functools, http.server, os, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(NoCache, directory=root)).serve_forever()
