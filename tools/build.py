#!/usr/bin/env python3
"""
build.py — assemble EddyChang.com from src/ into docs/ (the folder GitHub Pages serves).

    python3 tools/build.py

What it does
  1. Clears the files it generated last time from docs/, so a page removed from
     src/ disappears from the site. Images in docs/assets/img are kept.
  2. Copies src/assets/css and src/assets/js into docs/assets/.
  3. Wraps every src/pages/*.html content file in src/layout.html and writes
     docs/<path>/index.html. Each page starts with a <!--meta ... --> block that
     sets its title, description, path and body class.
  4. When show_market is true, wraps the three market dashboards — read live from
     the City of Edmonton Data project — in the site header and footer, and writes
     them under docs/market-stats/, docs/neighbourhoods/ and docs/sold-to-list/.
     When false, those pages are skipped and every <!--market-->…<!--/market-->
     block (menu, homepage section, footer link) is dropped.
  5. Writes docs/CNAME, docs/.nojekyll, docs/robots.txt and docs/sitemap.xml.

Settings live in site.config.json. Only the Python that ships with macOS is needed.
"""
import datetime
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC, OUT = ROOT / "src", ROOT / "docs"
CFG = json.loads((ROOT / "site.config.json").read_text(encoding="utf-8"))
DASH_ROOT = (ROOT / CFG["dashboards_root"]).resolve()
BASE_URL = f"https://{CFG['domain']}"
YEAR = str(datetime.date.today().year)
SHOW_MARKET = bool(CFG.get("show_market", True))

MARKET_RE = re.compile(r"<!--market-->(.*?)<!--/market-->", re.S)


def market_filter(text):
    """Keep (without the markers) or drop the <!--market-->…<!--/market--> blocks."""
    return MARKET_RE.sub(lambda m: m.group(1) if SHOW_MARKET else "", text)


LAYOUT = (SRC / "layout.html").read_text(encoding="utf-8")
HEADER = market_filter((SRC / "partials" / "header.html").read_text(encoding="utf-8"))
FOOTER = market_filter((SRC / "partials" / "footer.html").read_text(encoding="utf-8"))

META_RE = re.compile(r"^\s*<!--meta\s*(.*?)-->\s*", re.S)

FONT_LINKS = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    '<link href="https://api.fontshare.com/v2/css?f[]=general-sans@300,400,500,600&display=swap" rel="stylesheet">'
    '<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,wght@0,400;0,500;1,400;1,500&display=swap" rel="stylesheet">'
)

# Styles injected into the dashboard pages only: make room for the fixed header.
DASH_CSS = """<style id="ec-dash-frame">
body{margin:0;padding-top:96px!important}
@media(max-width:640px){body{padding-top:80px!important}}
</style>"""


def parse_page(text):
    """Split a page file into its meta dict and the remaining HTML content."""
    meta = {}
    m = META_RE.match(text)
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        text = text[m.end():]
    return meta, text


def tokens(path, root=None):
    depth = path.count("/")
    if root is None:
        root = "./" if depth == 0 else "../" * depth
    return {
        "{{root}}": root,
        "{{year}}": YEAR,
        "{{site}}": CFG["site_name"],
        "{{base_url}}": BASE_URL,
        "{{ehf}}": CFG["ehf_base"].rstrip("/"),
        "{{forms_endpoint}}": CFG.get("forms_endpoint", "").strip(),
    }


def fill(text, tok):
    for k, v in tok.items():
        text = text.replace(k, v)
    return text


def ga_snippet():
    gid = CFG.get("ga4_id", "").strip()
    if not gid:
        return "<!-- GA4: set ga4_id in site.config.json and rebuild -->"
    return (
        f'<script async src="https://www.googletagmanager.com/gtag/js?id={gid}"></script>'
        "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}"
        f"gtag('js',new Date());gtag('config','{gid}');</script>"
    )


def write(rel, text):
    p = OUT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")
    return p


def render_page(meta, content, path):
    tok = tokens(path, meta.get("root"))
    title = meta.get("title", CFG["site_name"])
    full_title = title if meta.get("title_is_full") else f"{title} · Eddy Chang, Edmonton REALTOR®"
    doc = (
        LAYOUT.replace("{{title}}", full_title)
        .replace("{{description}}", meta.get("description", ""))
        .replace("{{body_class}}", meta.get("body_class", "interior"))
        .replace("{{canonical}}", f"{BASE_URL}/{path}")
        .replace("{{extra_head}}", meta.get("extra_head", ""))
        .replace("{{page_css}}", meta.get("page_css", "page.css"))
        .replace("{{ga}}", ga_snippet())
        .replace("{{header}}", HEADER)
        .replace("{{footer}}", FOOTER)
        .replace("{{content}}", content)
    )
    return market_filter(fill(doc, tok))


def build_pages():
    urls = []
    for f in sorted((SRC / "pages").glob("*.html")):
        meta, content = parse_page(f.read_text(encoding="utf-8"))
        path = meta.get("path", f.stem + "/")
        special = meta.get("output")            # e.g. 404.html — written at the root as-is
        out_rel = special or (path + "index.html")
        write(out_rel, render_page(meta, content, "" if special else path))
        if not special:
            urls.append(f"{BASE_URL}/{path}")
        print(f"  page  {out_rel}")
    return urls


def wrap_dashboard(d):
    """Take a dashboard's own HTML and frame it with the site header and footer."""
    src = DASH_ROOT / d["source"]
    if not src.exists():
        print(f"  SKIP  {d['path']} — source not found: {src}")
        return None
    html = src.read_text(encoding="utf-8")
    path = d["path"]
    tok = tokens(path)
    title = f"{d['title']} · Eddy Chang, Edmonton REALTOR®"

    # Use the site's typeface instead of the dashboards' Lato.
    html = re.sub(r'<link[^>]*family=Lato[^>]*>\s*', "", html)
    html = html.replace("'Lato'", "'General Sans'").replace('"Lato"', '"General Sans"')

    head_extra = (
        FONT_LINKS
        + '<link rel="stylesheet" href="{{root}}assets/css/site.css">'
        + DASH_CSS
        + '<script src="{{root}}assets/js/site.js" defer></script>'
        + f'<link rel="canonical" href="{BASE_URL}/{path}">'
        + f'<meta name="description" content="{d["description"]}">'
        + ga_snippet()
    )
    if re.search(r"<title>.*?</title>", html, re.S):
        html = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", html, count=1, flags=re.S)
    else:
        head_extra = f"<title>{title}</title>" + head_extra
    html = re.sub(r"</head>", head_extra + "\n</head>", html, count=1)
    html = re.sub(r"<body([^>]*)>", lambda m: f"<body{m.group(1)}>\n{HEADER}\n<main id=\"main\">", html, count=1)
    html = re.sub(r"</body>", f"</main>\n{FOOTER}\n</body>", html, count=1)
    html = fill(html, tok)

    write(path + "index.html", html)
    for c in d.get("companions", []):
        cp = DASH_ROOT / c
        if cp.exists():
            shutil.copyfile(cp, OUT / path / cp.name)   # contents only, not the source's permissions
        else:
            print(f"  WARN  companion missing for {path}: {cp}")
    print(f"  dash  {path}index.html  <- {src.relative_to(DASH_ROOT)}")
    return f"{BASE_URL}/{path}"


def write_site_files(urls):
    write("CNAME", CFG["domain"] + "\n")
    write(".nojekyll", "")
    write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {BASE_URL}/sitemap.xml\n")
    today = datetime.date.today().isoformat()
    items = "".join(f"<url><loc>{u}</loc><lastmod>{today}</lastmod></url>" for u in urls)
    write("sitemap.xml",
          '<?xml version="1.0" encoding="UTF-8"?>'
          f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{items}</urlset>\n')


def clean_output():
    """Remove what the last build generated. docs/assets/img holds source images and is kept."""
    for child in OUT.iterdir():
        if child.name == "assets":
            for sub in child.iterdir():
                if sub.name != "img":
                    shutil.rmtree(sub) if sub.is_dir() else sub.unlink()
        elif child.is_dir():
            shutil.rmtree(child)
        else:
            child.unlink()


def main():
    OUT.mkdir(exist_ok=True)
    clean_output()
    for sub in ("css", "js"):
        s = SRC / "assets" / sub
        if s.exists():
            shutil.copytree(s, OUT / "assets" / sub, dirs_exist_ok=True)
    print("Building EddyChang.com -> docs/")
    urls = build_pages()
    if SHOW_MARKET:
        for d in CFG.get("dashboards", []):
            u = wrap_dashboard(d)
            if u:
                urls.append(u)
    else:
        print("  market pages off (show_market: false)")
    write_site_files(urls)
    forms = "set" if CFG.get("forms_endpoint", "").strip() else "NOT SET (forms open the visitor's email app)"
    print(f"Done. {len(urls)} URLs in sitemap. Forms endpoint: {forms}. Search links -> {CFG['ehf_base']}")


if __name__ == "__main__":
    sys.exit(main())
