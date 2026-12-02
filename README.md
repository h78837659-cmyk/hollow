# HOLLOW — two-faced portfolio

A single-page creative portfolio built around two masks: a **red** one and a **blue** one.
Plain HTML, CSS and JavaScript — no build step, no dependencies.

**Live site: [hollow-black.vercel.app](https://hollow-black.vercel.app)** — deployed on Vercel, redeploys on every push to `main`.

## View it

Open the live site above, or open `index.html` in a browser. Fonts load from Google Fonts, so you need an internet connection.

## What's on the page

| Section | What it does |
|---|---|
| Loader | Split face (red half / blue half), red→blue counter, halves slide apart |
| Red hero | The red mask **is the cursor**: follows the pointer, stays on screen, trails ink + gold fog, turns into the rage mask when it touches the **left or bottom** edge, shakes when the section comes into view |
| Working History | White section, red/blue glow, rows with a floating mask preview that follows the cursor, shiny hover text |
| Stats | Counters that count up, red / blue split band |
| Blue page | Same as the hero with the blue mask, blue fog trail and blue morph video frames |
| Selected Work | Red / blue cards; hover swaps calm → rage with a rattle |
| Contact | Diagonal red / blue split, both rage masks rise from the bottom |

## Files

```
index.html          page markup
style.css           all styles (palette tokens at the top)
main.js             all interactions (mask stage, fog, loader, counters, marquees)
assets/
  morph-sheet.webp       30 frames of the red calm→rage video (6 x 5 sprite sheet)
  blue-morph-sheet.webp  30 frames of the blue calm→rage video (transparent)
  *-sm.png               transparent mask cut-outs used in cards, loader, contact
  *.jpg                  original mask images
tools/                   how the assets above were made (not needed to run the site)
```

## Replace before publishing

- The name **HOLLOW** (nav, title, contact)
- `hello@example.com`
- Project names, stats numbers and social links

## Rebuilding the frame sheets

The sprite sheets were cut from the morph videos in a browser:

1. Put the video next to `tools/extract-red.html` (as `red-morph.mp4`) or `tools/extract-blue.html` (as `blue-morph.mp4`).
2. Serve the folder with `node tools/serve.js <folder> 5180 <output-folder>` — the third argument enables a `POST /save/<name>` endpoint that writes the result.
3. Open the extract page; it removes the background, packs 30 frames and saves the `.webp`.

`tools/cutout.ps1` (Windows PowerShell) makes the small transparent PNGs from the JPGs:

```powershell
powershell -ExecutionPolicy Bypass -File tools/cutout.ps1 -In assets/calm.jpg -Out assets/calm-sm.png
```
