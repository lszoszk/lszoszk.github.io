"""Smoke test the HTML that GitHub Pages will deploy (stdlib only)."""
import json
import sys
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
BASE = "https://lszoszk.github.io/"
SLUGS = ("unhrdb", "hudoc-researcher", "uhri", "hrc-voting",
         "african-charter-researcher", "travaux", "lean-law-map")
VIDEO_SLUGS = ("hudoc-researcher", "african-charter-researcher", "travaux")


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
        self.canonicals = []
        self.title = ""
        self.schema = ""
        self.json_ld = []
        self.inside_json_ld = False
        self.inside_title = False
        self.inside_schema = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "title":
            self.inside_title = True
        if tag == "script" and attrs.get("id") == "site-seo-schema":
            self.inside_schema = True
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.inside_json_ld = True
            self.json_ld.append("")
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
            self.inside_json_ld = False

    def handle_data(self, data):
        if self.inside_title:
            self.title += data
        if self.inside_schema:
            self.schema += data
        if self.inside_json_ld:
            self.json_ld[-1] += data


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
    videos = [obj for raw in parser.json_ld for obj in [json.loads(raw)]
              if isinstance(obj, dict) and obj.get("@type") == "VideoObject"]
    if route in ("tools/" + slug + "/" for slug in VIDEO_SLUGS):
        assert len(videos) == 1, (route, "missing or duplicate VideoObject")
    for video in videos:
        date = datetime.fromisoformat(video["uploadDate"].replace("Z", "+00:00"))
        assert date.utcoffset() is not None, (route, "uploadDate needs a timezone")
        assert "T" in video["uploadDate"], (route, "uploadDate needs a time")
        assert video["author"]["url"] == BASE, (route, "missing author homepage")
        for field in ("name", "description", "thumbnailUrl", "contentUrl"):
            assert video[field].strip(), (route, field)
        for field in ("thumbnailUrl", "contentUrl"):
            asset = urlparse(video[field])
            assert asset.scheme == "https" and asset.netloc == "lszoszk.github.io", (route, field)
            assert (ROOT / asset.path.lstrip("/")).is_file(), (route, asset.path)
    print("SEO OK:", route or "/")
