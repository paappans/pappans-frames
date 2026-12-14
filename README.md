# Paappans Frames: Wedding Photography Website

A **single-page** static website for **Paappans Frames**, a wedding photography and film studio in Kerala.
It's built with plain HTML, CSS and JavaScript. There are no frameworks and no build step.

Everything lives in `index.html`. The menu scrolls smoothly to each section and highlights the section you're in (scroll-spy).

| Menu item | Section id | What's in it |
| --- | --- | --- |
| *(logo)* | `#top` | Hero slideshow, headline, "Check Your Date" |
| About | `#about` | Our story (dark band), our approach (3 values), counters |
| | | Featured stories (4 couples) and the pinned "Moments" horizontal gallery |
| Services | `#services` | Photography, Films, Pre-wedding, Albums, then the 4-step process |
| Portfolio | `#portfolio` | Category filters, masonry grid with "Show more", lightbox |
| | | Testimonials slider, FAQ (`#faq`), founder profile (`#team`) |
| Contact | `#contact` | CTA band, full enquiry form (`#enquiry`), studio details |
| | | Instagram strip, footer |

Any section can be linked directly, for example `index.html#services`. You can also pre-filter the portfolio with `index.html?filter=weddings#portfolio`, or open the enquiry form with a service already chosen: `index.html?service=film#enquiry` (values: `photography`, `film`, `photo-film`, `pre-wedding`, `album`, `custom`).

---

## Run it locally

**Option 1: just open it.** Double-click `index.html`. Everything works from `file://`.

**Option 2: use a local server** (closer to the live site):

```bash
npx serve .
# then open the URL it prints, e.g. http://localhost:3000
```

Two things load from the internet: Google Fonts and the optional Lenis smooth-scroll library (from unpkg).
If either fails to load, the site still works. You'll get system fonts or normal scrolling instead.

---

## Host it on GitHub Pages

1. Create a repository and upload everything in this folder (`index.html`, `css/`, `js/`, `assets/`, `README.md`).
2. Add an empty file named `.nojekyll` in the root. It tells GitHub to serve the files as they are.
3. Go to **Settings → Pages → Build and deployment**. Under **Source**, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
4. The site goes live at `https://<username>.github.io/<repo>/`. Every path is relative, so it works at that address or on a custom domain.

GitHub Pages can't receive form submissions itself, so the enquiry form emails through FormSubmit (see below).

---

## Folder structure

```
├── index.html                  the whole site
├── assets/
│   ├── images/                 all photos as WebP: pf-NN.webp (full size) + pf-NN-sm.webp (640px), og-image.jpg
│   ├── logo/                   logo + favicon files (see Rebranding → Logo)
│   └── icons/                  stand-alone copies of the SVG icons used inline in the page
├── css/
│   ├── variables.css           ★ ALL brand tokens: colours, fonts, type scale, spacing, radii, easing
│   ├── base.css                reset, typography, utilities
│   ├── layout.css              header, menu, footer, every section's layout
│   ├── components.css          buttons, cards, gallery, lightbox, forms, slider, accordion, marquee, cursor, preloader
│   └── animations.css          keyframes, scroll-reveal states, reduced-motion rules
└── js/
    ├── main.js                 smooth scroll, menu links + scroll-spy, header, mobile menu, cursor, magnetic buttons, slider, accordion
    ├── animations.js           preloader, line-by-line headings, scroll reveals, parallax, hero slideshow, counters, pinned gallery
    ├── gallery.js              portfolio filters, "Show more", masonry layout, lightbox
    └── form.js                 form validation + success state (+ where to connect a form service)
```

Photos are **WebP only**, which is about 55% smaller than the original JPEGs (8 MB for all 64 photos at two sizes). Each `<img>` lists both sizes in `srcset`, so phones download the 640px file and large screens the full one. Off-screen images load lazily.

`og-image.jpg` stays a JPEG on purpose. It's the preview image for links shared on WhatsApp and Facebook, and JPEG is the safest format there.

The original JPEGs were moved out of the site to `../pappans-frames-original-photos/` (same order: `pf-01` is the first file alphabetically). Keep that folder as your master copies, or delete it.

---

## Rebranding checklist

### 1. Logo
All logo files are in `assets/logo/`. Each is the brand logo recoloured to the site palette (forest `#1f3a2c`, cream `#f5efe4`) on a transparent background:

- `logo.webp`: header logo, forest (side-by-side version: mark + "PAAPPANS FRAMES / WEDDING COMPANY"). Shown once you scroll and the header turns ivory. Its width is set in CSS (`.brand__logo` in `css/layout.css`).
- `logo-light.webp`: the same in cream, shown in the header over the dark hero photo.
- `logo-stacked-light.webp`: full stacked logo in cream, used in the footer.
- `logo-stacked.webp`: full stacked logo in forest, used as the `logo` in the JSON-LD block (Google).
- `mark.webp`: the mark alone in forest, used by the preloader (wipes in from left to right).
- `favicon-48.png`, `apple-touch-icon.png`: browser-tab and home-screen icons (cream mark on forest). These stay PNG because not every browser accepts WebP icons.

To change the logo again, replace these files keeping the same names and pixel ratios, or update the `width`/`height` attributes in `index.html` to match.

### 2. Studio name
Find and replace `Paappans Frames` in `index.html`. Also check:

- `<title>`, `meta description` and the `og:*` tags in `<head>`
- the JSON-LD block in `<head>` (`"name"`, `"alternateName"`)
- the script signature "with love, Paappans" in the About section
- the Instagram handle `@paappans_frames_` and the link `instagram.com/paappans_frames_`

### 3. Colours
Edit `css/variables.css` only. The main tokens are:

| Token | Used for |
| --- | --- |
| `--color-ivory` | page background |
| `--color-forest` / `--color-forest-deep` | dark green bands, footer |
| `--color-terracotta` | buttons, italic accent words, testimonial band |
| `--color-gold` / `--color-gold-light` | hairlines, ornaments, accents on dark |
| `--color-sage` | form panel |
| `--color-ink`, `--color-taupe` | text |

Keep text colours at **WCAG AA contrast** (4.5:1). The current pairs all pass.

Three colours are hard-coded inside SVG data URIs, because CSS variables can't reach inside them. Search the CSS for `%239c5139` (select arrow) and `%23f5efe4` (Instagram hover icon), and `index.html` for `#b89b72` (the hero curve line).

### 4. Fonts
1. In `index.html` `<head>`, change the Google Fonts `<link>` (search for `fonts.googleapis.com`).
2. In `css/variables.css`, update `--font-display`, `--font-body` and `--font-script`.

The current pairing is **Cormorant Garamond** (headings), **Jost** (body) and **Pinyon Script** (signature accent only).

### 5. Contact details (currently PLACEHOLDERS)
Search `index.html` for `PLACEHOLDER`. These are all invented and must be replaced:

- phone `+91 98765 43210` / `tel:+919876543210`
- WhatsApp `https://wa.me/919876543210`
- email `hello@paappansframes.com`
- address "Kaloor, Kochi, Kerala 682017" and opening hours
- the domain `https://www.paappansframes.com/` in `canonical`, `og:url`, `og:image` and JSON-LD. If the site lives at a `github.io` address, use that instead.

### 6. Copy that's placeholder
All of these are realistic but invented, so check or replace them before launch:

- couple names, venues and dates
- testimonials
- counters (650+ celebrations, 9 years, …)
- FAQ answers

The founder section (Eldho Joseph) uses real copy and photo (`assets/images/founder-eldho*.webp`).

---

## Connecting the enquiry form

The form (name, email, phone required; message optional) is emailed through [FormSubmit](https://formsubmit.co): free, no account, works on GitHub Pages. `js/form.js` POSTs it with `fetch`. Every message is a popup toast, with no inline text: validation errors, "Thank you", and send failures. Invalid fields also get a red outline.

- **Which inbox:** the address at the end of the form's `action` (`https://formsubmit.co/ajax/ADDRESS`). It's currently `paappansframes@gmail.com`.
- **Activation:** the first enquiry sent to a new address isn't delivered. FormSubmit emails that inbox an "Activate Form" link instead, and the site shows a toast saying so. Click the link once, and from then on every enquiry arrives.
- Set `USE_REMOTE = false` in `js/form.js` to demo the form without sending.
- FormSubmit's server was down (Cloudflare 521) on 2026-12-08. While it's down, visitors get the error toast pointing them to WhatsApp. [Web3Forms](https://web3forms.com) is a drop-in alternative if that keeps happening.
- `PF.toast('Message', 'success' | 'error')` can show the same popup from any script.

The footer newsletter field is front-end only (`main.js`, "Newsletter"). Connect it to Mailchimp, Brevo or similar the same way.

---

## Editing photos and content

- **Add a portfolio photo:** make the two WebP files (below), then copy an existing `<a class="masonry__item">` block in the Portfolio section. Set `href` (the full-size WebP), `data-category` (space-separated: `weddings pre-wedding candid portraits`), and the `<img>` `width`/`height`/`alt`. The layout is calculated from `width`/`height`, so keep those accurate. Captions are switched off on purpose (the names and places were not correct); to show one, add `data-caption="…"` (lightbox) and a `<span class="masonry__cap" aria-hidden="true">…</span>` (hover).
- **Photos per "Show more" click:** `pageSize()` in `js/gallery.js` (12 on tablet and desktop, 8 on mobile).
- **Make the WebP files** for a new photo with ffmpeg (or any image tool such as squoosh.app):
  ```bash
  ffmpeg -i photo.jpg -c:v libwebp -quality 78 assets/images/pf-65.webp
  ffmpeg -i photo.jpg -vf scale=640:-2 -c:v libwebp -quality 74 assets/images/pf-65-sm.webp
  ```
- **Hero slides:** the `hero__slide` blocks at the top of the page. The first slide is preloaded in `<head>` (`rel="preload"`), so update that too if you change it.
- **Add a menu item:** add the link to the header nav, the mobile menu and the footer list (`href="#your-id"`). Then give the section `id="your-id"` and `data-spy` so scroll-spy highlights it.

---

## Motion and accessibility notes

- Easing is `cubic-bezier(0.22, 1, 0.36, 1)` everywhere. Only `transform`, `opacity` and `clip-path` are animated.
- The preloader runs once per browser session (`sessionStorage`).
- `prefers-reduced-motion: reduce` turns off the preloader, parallax, marquee, custom cursor, slideshow autoplay and the pinned gallery, and shows all content immediately.
- Without JavaScript, all content is still visible, including every portfolio photo. A 3-second failsafe in `<head>` reveals everything if `animations.js` fails to run.
- The site has a skip link, a single `<h1>`, visible focus rings and descriptive alt text. Menu links move keyboard focus to the section they open. The menu, filters, "Show more", slider, accordion and lightbox all work by keyboard (← → Esc in the lightbox, ↑ ↓ in the FAQ). The mobile menu and lightbox trap focus while open.
- Tested in Chrome at 375, 768, 1024 and 1440px with zero console errors.
