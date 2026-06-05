from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

PORT = 5501
ROOT = Path(__file__).resolve().parent


ROUTE_FILES = {
    "/landing": ROOT / "apps" / "landing" / "index.html",
    "/termos": ROOT / "legal" / "terms.html",
    "/privacidade": ROOT / "legal" / "privacy.html",
    "/reembolso": ROOT / "legal" / "refund.html",
    "/contato": ROOT / "legal" / "contact.html",
}


class NoCacheHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        parsed_path = unquote(urlparse(path).path)

        if parsed_path in ROUTE_FILES:
            return str(ROUTE_FILES[parsed_path])

        if parsed_path.startswith("/landing/"):
            relative = parsed_path.removeprefix("/landing/")
            return str(ROOT / "apps" / "landing" / relative)

        if "." not in Path(parsed_path).name and not parsed_path.startswith(("/assets/", "/legal/", "/apps/")):
            return str(ROOT / "index.html")

        return super().translate_path(path)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), NoCacheHandler)
    print(f"ESTOQ rodando em http://localhost:{PORT}")
    server.serve_forever()
