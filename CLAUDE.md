# Memory

## Preview and Production Workflow

- Latest user instruction (2026-10-23): implement and verify all requested changes in the local preview first. Accumulate the changes without committing, pushing, or deploying each item. Only after the user explicitly says the whole batch is ready to release (「全部改好，可以進版」), run `npm.cmd run build`, commit the relevant batch, push to `origin/main`, and verify the GitHub Pages deployment at `https://lfx1022.github.io/`.
- Follow the full workflow in `AGENTS.md` under「預覽與正式站更新流程」. Keep unrelated work and private/local context files out of commits; never force push.
- This replaces the earlier authorization to automatically publish after each completed change. It does not authorize unsolicited website/content changes.

## Session Start Routine
When the user says「開工」, treat it as the explicit trigger to start a work session on this project:
1. Run `git fetch origin` then check sync status (`git status`, and compare `main` vs `origin/main` with `git log --oneline main..origin/main` / `origin/main..main`). Report whether local is ahead/behind/diverged/in sync, and whether the worktree is clean. Check only; do not pull, commit, push, or overwrite local changes unless separately authorized.
2. Confirm the LFX preview server is running; start it with `npm.cmd run dev` if needed.
3. Verify that `http://localhost:3000/` serves the LFX site, then open it in the default browser. Do not use `http://127.0.0.1:3000/`, because TenderDocTransfer may occupy that exact address.
4. Read the most recent entry in "LFX.com Work Notes" below and summarize it for the user before proceeding.

## LFX.com Work Notes
- 2026-08-14: Checked GitHub sync. Local `main` was behind `origin/main` by 4 commits; fast-forwarded to `d423fd1`.
- Verified `HEAD == origin/main` after update and worktree was clean.
- `npm run build` is blocked by PowerShell `npm.ps1` execution policy; use `npm.cmd run build`.
- Build passed. It regenerates `public/archives/triumph-daytona-archive` output and can dirty the worktree; restore tracked archive output and delete the new `_next/static/<build-id>/` folder if only verifying sync.

- 2026-08-14: Optimized mobile model interaction. `Daytona660ThreeModel` now lets canvas own touch gestures for one-finger orbit/two-finger zoom; `Motorcycle360` uses ref-backed drag state for more reliable swipe. `npm.cmd run build` passed; archive build output was cleaned back out. User later pasted unrelated CAD/model images by mistake; ignore for site work.

- 2026-09-07: Fixed slow mobile page load, in 3 commits pushed to `origin/main` (`717b326`, `02e1dd4`, `d9a4a26`):
  - Compressed oversized images in place (resize >2000px longest edge, mozjpeg q78 / PNG palette q85). `public/images` 149MB→25.6MB; Daytona archive source images (`archives/triumph-daytona-archive/public/images/models`) 6.2MB→2.3MB. Sampled quality checks looked fine at web sizes. Script used `sharp` (installed with `--no-save`, not a persisted devDependency — reinstall if this needs repeating).
  - `public/images` still has ~174MB of uncompressed video (`.mp4`/`.mov`, one file 68MB) — not touched, this machine has no `ffmpeg`. Biggest remaining mobile-load lever if revisited.
  - Story cards' `<video autoPlay>` was mounting/loading eagerly for every story regardless of scroll position. Extracted `components/LazyVideo.tsx` (IntersectionObserver, 600px rootMargin, same pattern as `Motorcycle360`) and wired it into `components/sections/SelectedWorks.tsx`.
  - Added BIM full name ("Building Information Modeling，建築資訊模型") to the "03 / 工作與 BIM" paragraph in `data/profile.ts` — first and only place it's spelled out.
  - Known issue, deferred by user (not fixed): `public/images/motorcycles/daytona660/Daytona660360/*.PNG` (all 36 frames) are actually browser screenshots of the Triumph official site's 360 configurator, including the user's own browser tab bar — not real product photos. Currently live on the site's Daytona 660 360° viewer.
  - Operational note: don't run `npm.cmd run build` while `npm run dev` is also running against the same working tree — it clobbers the dev server's `.next` cache and the dev server starts 404ing until restarted (had to `rm -rf .next` and restart; picked up port 3001 since 3000 was stuck).

- 2026-09-20: Fixed sideways photos + cut first-load payload; pushed to `origin/main`.
  - `IMG_9573.jpg` (小豆腐 #1), `IMG_1720.JPG` (展間的 Merlot) and its unused duplicate `660250102.JPG` were stored with landscape pixels and no EXIF (already so before the 09-07 compression), so browsers showed them lying on their side. Rotated 90° CW from the pre-compression originals in git (`717b326^`) and re-encoded with the same 2000px / mozjpeg q78 settings. Checked every other image via contact sheets — none else sideways.
  - First-load audit (cold cache, no scroll) was ~6MB+: two autoplay videos fetched in full (`IMG_4147.mp4` 2.6MB, `250110.mp4` 1.4MB), 13 below-fold `<link rel=preload>` images from `priority` props and the Panigale `<img>` gallery, plus `JournalCarousel`'s mount-time neighbour prefetch. Now 4 requests / 534KB (hero textures only). Fixes: removed below-fold `priority`, `loading="lazy"` on `DreamGarageGallery` imgs, `LazyVideo` (now supports `fit: "contain"`) for the journal + setup finale videos, IntersectionObserver gate on the journal prefetch.
  - Root cause of "site still slow" is GitHub Pages itself from Taiwan: ~50KB/s via Fastly SIN vs ~1.6MB/s from Cloudflare CDN (measured with curl). Moving the static export to Cloudflare Pages is the remaining big lever — not done, user's call.
  - Windows Firewall blocks LAN access to `next dev` (network profile is Public, no inbound rule for node.exe); needs an elevated `New-NetFirewallRule` for TCP 3000 if the Mac should preview. Chrome extension can't screenshot / trigger lazy-load in a background tab — bring the tab to the front before measuring.

- 2026-12-09: Added 饅頭 (2016 Honda CBR1000RR Fire Blade SC59, owned since 2026/10/22) to 現役車庫, after 豆腐: gallery `cbr1000rrGallery` + `mantouJournal` in `data/motorcycles.ts`, ownership `garageOwnership.mantou`, wordmark text style `.garage-name-mantou`. Added Tofu shell-swap entries (2026/11/21). `Carousel` hides arrows/dots when there's only one slide.
  - Journal dates come from photo EXIF / QuickTime metadata (Node script, no exiftool on this machine). Screenshots and LINE-forwarded images often have no EXIF, and IMG numbers aren't reliably chronological — ask when missing.
  - Video re-encode with ffmpeg (gyan.dev essentials, downloaded to a session scratchpad, not installed): H.264 CRF 24, ≤30fps, `+faststart`. 6 videos 181.8MB → ~28MB (incl. BIM 懸臂 67.7→3.9MB; wuqiao steel-truss now 720p). Two moto MOVs became `.mp4` + `-poster.jpg`. Originals archived under `records/**/originals/` (gitignored).
  - Still open: `public/images/BIM/IMG_0405.MOV` (12MB) is unreferenced (site uses `IMG_0405.mp4`) — asked user whether to move it to records, no answer yet.