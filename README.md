# Underway Apps website

Plain HTML pages: the Underway Apps home page, a page for each app (RadioMate, SlipMate, FloatMate), SlipMate's Tour the App and User Guides (`pages/slipmate/`), Boating Guides, and the pages the stores ask for: Privacy Policy, Terms, Support, Delete account, and `/get` (one QR code that sends iPhones to the App Store and Android phones to Google Play). The menu in the title bar is in `pages/_layout.html`, so it is the same on every page.

## Links in account emails
The confirmation links in the app’s emails send people to the home page (the Site URL in Supabase). A small script there (`authLanding` in `build.mjs`) takes the sign-in details out of the address and moves the visitor to `email-confirmed.html`, which tells them to go back to the app. It covers sign-up, email change and expired links. Keep `{{authLanding}}` at the top of `pages/index.html`.

## Screenshots on Tour the App
Each section of `pages/slipmate/tour.html` has a slot such as `{{shot:tour-home|caption}}`. Until a picture is added it shows a dashed "Screenshot coming soon" box with the file name it is waiting for.
To add one: save the phone screenshot as `pages/screenshots/<slot name>.webp` (`.png` or `.jpg` also work), for example `pages/screenshots/tour-home.webp`, then run `npm run build`. The build lists the slots still waiting. The slots are: tour-home, tour-offline, tour-setup, tour-vessel, tour-hours, tour-maintenance, tour-parts, tour-safety, tour-float-plan, tour-destinations, tour-fuel, tour-export. The same `{{shot:...}}` slot works on any page.

## Search engines and link previews
- The build writes `site/sitemap.xml` (every page, for Google) and points `robots.txt` at it. Each page gets a canonical link (its one official web address).
- To keep a page online but out of search results and the sitemap, put `<!-- robots: noindex -->` at the top of it (the Delete account page has this).
- Each app's page carries a short SoftwareApplication description for Google, built in `build.mjs`. The store links are added to it automatically once they are set in `config.json`.
- `pages/share.png` (1200×630) is the picture shown when someone shares a SlipMate link, and `pages/share-underway.png` is for every other page. Their layouts are `share-image.html` and `share-image-underway.html`. To remake one, open its layout file in Chrome with the window at 1200×630 and take a screenshot, or ask Claude.

## See it on your PC
In PowerShell: `cd G:\Underway\underway-website`, then `npm run preview`, then open http://localhost:8080 in your browser. It rebuilds first, so after editing `pages/` or `config.json`, stop it (Ctrl+C) and run it again.

## Edit and rebuild
1. Edit `config.json` (domain, support email, store links) or a page in `pages/`.
2. In this folder run `npm run build`. It rewrites the `site/` folder and prints anything still missing.
3. Run `npm run check`. It makes sure every link works and no old address has been lost.
4. Commit and push. GitHub Pages publishes the `site/` folder automatically (see `.github/workflows/pages.yml`). Remember to run `npm run build` first, because `site/` is what goes live.

## When FloatMate goes live
Put its links in `config.json` (`floatmateAppStoreUrl`, `floatmatePlayStoreUrl`) and rebuild. The store buttons turn on, QR codes appear and the "Coming soon" labels go away.

## Before submitting to the stores
- Set `siteUrl` and `supportEmail` in `config.json` (the page shows `YOUR-DOMAIN` until then).
- Both store links are set. SlipMate's buttons go through `app-store.html` and `google-play.html` so Cloudflare Web Analytics counts each tap; QR codes and `/get` go straight to the store.
- Make sure the Privacy Policy and Terms match the Apple privacy labels and Google Data safety form.

URLs to paste into the stores: Privacy `/privacy.html`, Support `/support.html`, Account deletion (Google) `/delete-account.html`, Terms `/terms.html`.
