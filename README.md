# EddyChang.com — site source

The personal/business website at **eddychang.com**. Plain HTML, CSS and JavaScript,
served free by **GitHub Pages** from the `docs/` folder of the
`eddychang23-hub/eddychang.com` repository. Nothing to install beyond the Python that
ships with macOS.

Buyer search, listings and community pages are **not** here: they live on the
myRealPage site (Edmonton Home Finders). This site links to them.

## What is where

| Path | Purpose |
| --- | --- |
| `src/pages/*.html` | One file per page. A `<!--meta … -->` block at the top sets the title, description and URL path. |
| `src/layout.html` | The page shell: head, header slot, content slot, footer slot. |
| `src/partials/header.html`, `footer.html` | The shared header and footer. Edit once, every page changes. |
| `src/assets/css/site.css` | Brand tokens and the shared chrome. Loaded by every page, including the dashboards, so everything in it is prefixed `ec-`. |
| `src/assets/css/page.css` | Typography and section styles for the site's own pages. |
| `src/assets/js/site.js` | Header state, menus, form submission. |
| `docs/` | **The built site — what GitHub serves.** Never edit it by hand except to add images to `docs/assets/img/`; everything else is regenerated on each build. |
| `tools/build.py` | Builds `docs/` from `src/` and wraps the market dashboards. |
| `forms-endpoint/` | The Apps Script that receives the Contact and Home Evaluation forms. Setup steps are at the top of `Code.gs`; `sh paste.sh code` puts it on the clipboard. |
| `site.config.json` | Domain, where search links point, the forms endpoint, the GA4 id, the market-pages switch and the dashboard sources. |

## Make a change

1. Edit the page in `src/pages/` (or the CSS/JS in `src/assets/`). Button arrows are always
   `&#x2197;&#xFE0E;` — see `1 - Instructions/Website Editing Instructions.md`.
2. Build:

   ```bash
   python3 tools/build.py
   ```

3. Check it locally (then open http://localhost:8765):

   ```bash
   python3 -m http.server 8765 --directory docs
   ```

4. Publish:

   ```bash
   git add -A && git commit -m "Describe the change" && git push
   ```

   GitHub Pages updates within a minute or two.

## The market dashboards

Off for now: `show_market` is `false` in `site.config.json`, so the build leaves out the
three dashboard pages and every `<!--market-->…<!--/market-->` block (the Market menu, the
homepage market section and the footer link). Set it to `true` and rebuild to publish them.

When on, `market-stats/`, `neighbourhoods/` and `sold-to-list/` are generated from the
City of Edmonton Data project's own output files (paths in `site.config.json`) and never
edited by hand here. After the monthly **Process New Data** run in that project, rebuild
and push this site to publish the new month.

## Switching search links to Edmonton Home Finders

Every buyer-search link (Search Homes, Map Search, Mortgage Calculator, the eight community
links) is built from `ehf_base` in `site.config.json`. While the myRealPage site still
answers at ecrealty.ca that value is `https://ecrealty.ca`. Once edmontonhomefinders.ca
points at myRealPage, change it to `https://www.edmontonhomefinders.ca`, rebuild and push.

## Forms

Until `forms_endpoint` is set in `site.config.json`, submitting a form opens the visitor's
email app with the details pre-filled. Once the Apps Script web app is deployed, paste its
`/exec` URL there, rebuild and push; submissions then land in the Google Sheet and in
echang@royallepage.ca.

## Analytics

Set `ga4_id` in `site.config.json` (a `G-…` measurement id) and rebuild to add Google
Analytics to every page. Left empty until Phase 3.

## Hosting and DNS

- GitHub: repository `eddychang23-hub/eddychang.com` → Settings → Pages → source
  `main` / `docs`, custom domain `eddychang.com`, Enforce HTTPS on. The domain is also
  verified under the account's Settings → Pages, which stops anyone else claiming it.
- GoDaddy DNS for eddychang.com: four `A` records on `@` to GitHub Pages
  (`185.199.108.153`, `.109.153`, `.110.153`, `.111.153`), `www` as a `CNAME` to
  `eddychang23-hub.github.io`, and a `_github-pages-challenge-eddychang23-hub` TXT record.
  The Google Workspace `MX` and `TXT` records are separate and must stay as they are.
