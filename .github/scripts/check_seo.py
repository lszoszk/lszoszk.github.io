"""Smoke test the HTML that GitHub Pages will deploy (stdlib only)."""
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
BASE = "https://lszoszk.github.io/"
SLUGS = ("unhrdb", "hudoc-researcher", "uhri", "hrc-voting",
         "african-charter-researcher", "travaux", "lean-law-map")


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
        self.canonicals = []
        self.title = ""
        self.schema = ""
        self.inside_title = False
        self.inside_schema = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "title":
            self.inside_title = True
        if tag == "script" and attrs.get("id") == "site-seo-schema":
            self.inside_schema = True
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            if key:
                self.meta.setdefault(key, []).append(attrs.get("content", ""))
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))

    def handle_endtag(self, tag):
        if tag == "title":
            self.inside_title = False
        if tag == "script":
            self.inside_schema = False

    def handle_data(self, data):
        if self.inside_title:
            self.title += data
        if self.inside_schema:
            self.schema += data


titles = set()
for route in ("", "tools/", *("tools/" + slug + "/" for slug in SLUGS)):
    page = ROOT / route / "index.html"
    parser = Metadata()
    parser.feed(page.read_text(encoding="utf-8"))
    title = parser.title.strip()
    assert title and title not in titles, (route, "missing or duplicate title")
    titles.add(title)
    assert parser.canonicals == [BASE + route], (route, parser.canonicals)
    expected = {"og:title": title, "og:url": BASE + route, "twitter:title": title}
    for key, value in expected.items():
        assert parser.meta.get(key) == [value], (route, key, parser.meta.get(key))
    for key in ("description", "og:description", "og:image", "twitter:image"):
        assert len(parser.meta.get(key, [])) == 1 and parser.meta[key][0].strip(), (route, key)
    assert parser.meta["description"] == parser.meta["og:description"], route
    image = urlparse(parser.meta["og:image"][0])
    assert image.scheme == "https" and image.netloc == "lszoszk.github.io", (route, image)
    assert (ROOT / image.path.lstrip("/")).is_file(), (route, image.path)
    if not route:
        graph = json.loads(parser.schema)["@graph"]
        profile = next(obj for obj in graph if obj["@type"] == "ProfilePage")
        assert profile["mainEntity"]["@type"] == "Person"
    elif route != "tools/":
        entity = json.loads(parser.schema)["mainEntity"]
        assert entity["@type"] == "WebApplication" and entity["url"].startswith(BASE), route
    print("SEO OK:", route or "/")
