# ZBLL Trainer

Static build of the ZBLL algorithm trainer (T, U, L, Pi, H: 328 cases; Sune and Antisune are not included).

**Live site (permanent):** https://colecloud.github.io/zbll-trainer/

Hosted on GitHub Pages from the root of the main branch. This repo contains only the built site. All asset paths are relative, so it works under the /zbll-trainer/ subpath.

## Use it
Open the site in a desktop or phone browser. Progress (Encountered / Partially learned / Mastered) is saved in this browser under stable case IDs such as T-BBFF-AsA. Marks are stored per origin, so they stay on each device and are not synced between devices. Use **Export** / **Import** at the bottom of the menu to move progress between browsers or devices.

### Install as an app
- **iPhone / iPad:** Safari, Share, Add to Home Screen
- **Android:** Chrome, menu, Install app (or Add to Home Screen)

### Moving marks from the old flypod link
The old link (https://4f9411a332274abc.flypod.page, expires Dec 22) shows a **Move to permanent link** banner. It opens https://colecloud.github.io/zbll-trainer/#import=... and on load the site merges those marks into localStorage (existing marks are kept), clears the hash and shows a "Marks moved" toast. The iPhone home-screen app has its own storage, so the banner also has **Copy marks code**; the home-screen app then offers a **Paste** bar when it has no marks.

## Updating the site
From the project root (maintainers), after editing src/:

    ./deploy_pages.sh              # build + commit/push to GitHub main (Pages redeploys in about a minute)
    ./deploy_pages.sh --flypod     # also update the flypod copy (transition; shows the move banner)
    ./deploy_pages.sh --flypod-only
    ./deploy_pages.sh --no-deploy  # build pages/ and pages-flypod/ only

When version.json changes, phones and browsers that already have the tab or installed app open reload within about 10 seconds (or sooner on return to the tab).
