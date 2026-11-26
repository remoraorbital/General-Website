# Remora Orbital: public website

The company website at **https://remoraorbital.co.uk/**. Plain HTML, CSS and JavaScript with no build step and no dependencies, served by GitHub Pages.

The founders' workspace is a separate site in the `remoraorbital/Website` repo at `admin.remoraorbital.co.uk`. Nothing here affects it.

```
index.html          the page
404.html            "not found" page (GitHub Pages serves it automatically)
css/site.css        all styles; colour and type tokens are at the top
js/site.js          mobile menu, hero animation, zone-defence diagram, contact form
assets/fonts/       self-hosted fonts (Inter, Geist Mono) and their licences
assets/img/         logo, founder photos, favicon, social preview image (og.png)
CNAME               the custom domain: remoraorbital.co.uk
.nojekyll           tells GitHub Pages to serve files as they are
robots.txt
```

## One-time setup

### 1. Turn on GitHub Pages
Repository **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**. Under **Custom domain**, enter `remoraorbital.co.uk` and **Save**. The `CNAME` file already holds it.

### 2. Point the domain at GitHub
Wherever the DNS for `remoraorbital.co.uk` is managed, add these records for the bare domain (Name/Host `@`):

| Type | Value |
| --- | --- |
| A | `185.199.108.153` |
| A | `185.199.109.153` |
| A | `185.199.110.153` |
| A | `185.199.111.153` |

Optional, so `www.remoraorbital.co.uk` also works: Type `CNAME`, Name `www`, Value `remoraorbital.github.io`.

Remove any other A or AAAA records on `@` (for example a registrar's parking page). **Leave the `admin` CNAME and the MX records alone**: they run the workspace and deliver email to info@remoraorbital.co.uk. If the domain is on Cloudflare, set Proxy status to **DNS only**.

Back in **Settings → Pages**, wait for the DNS check to pass (minutes to a few hours), then tick **Enforce HTTPS**. Check GitHub's "Managing a custom domain" docs if the IP addresses above have changed.

### 3. Activate the contact form
The form sends messages through FormSubmit (formsubmit.co, free, no account) to info@remoraorbital.co.uk. Once the site is live, send one test message from it. FormSubmit emails that inbox a one-time activation link; click it, and every message after that arrives as an email listing name, surname, company, email and inquiry. Hitting Reply goes straight to the sender.

FormSubmit's activation email also offers a random alias for the address. To hide the address from spam bots, put that alias in place of the email in `ENDPOINT` in `js/site.js` and in the form's `action` in `index.html`.

## Editing

- **Copy** lives in `index.html`, one `<section>` per numbered part (§00–§06).
- **Colours and fonts** are CSS variables at the top of `css/site.css`. International orange (`--signal`) is reserved for guard nodes and active states.
- **The diagram:** guard-node positions, starting customers and the intercept timings are in the "Zone-defence simulation" block of `js/site.js`.
- To publish a change, commit to `main`; GitHub Pages redeploys in a minute or two.

## Fonts

- Body and headings: **Inter** (SIL OFL 1.1), self-hosted, Latin subset. To switch to Geist Sans, put `Geist-Regular.woff2`, `Geist-Medium.woff2` and `Geist-SemiBold.woff2` in `assets/fonts/` and uncomment the three `@font-face` blocks at the top of `css/site.css`.
- Labels and data: **Geist Mono** (SIL OFL 1.1), self-hosted.
- The only outside request the page makes is the contact form's call to FormSubmit. No Google Fonts or analytics.
