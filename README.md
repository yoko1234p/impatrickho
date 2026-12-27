# Patrick Ho · Portfolio

A bilingual portfolio built with React, TypeScript, Vite and Three.js. A folded gold swallow leads the reader from Patrick’s portrait on Victoria Harbour to a theatre, a display of languages, a project index, his desk, his career and a letter at daybreak. The theatre plays product films on a phone, tablet or laptop. The project index covers 18 commercial systems, 11 personal projects and two academic projects. Company work comes first.

## Run locally

Use Node 24 with Bun 1.3. The website uses the public, pre-rendered media. The optional production tools live separately in `studio/`.

```sh
bun install --frozen-lockfile
npm run dev -- --host 127.0.0.1 --port 5176 --strictPort
```

- Open `http://127.0.0.1:5176/` for English or `http://127.0.0.1:5176/?lang=zh` for Traditional Chinese. Sound starts off. The pause button and the system’s reduced motion preference suppress automatic motion.
- The homepage and the 30-second reel share one quiet mix. Export `public/media/nocturne.mp3` from the private master with `-af "volume=-15dB,afade=t=in:d=1.2:curve=hsin" -c:a libmp3lame -q:a 2`. The master already fades out. Rebuild the reel when the mix changes. The media audit checks the level of both files and catches jumps between players.
- The opening script starts the curtain and fetches the portrait alongside React on a WebGL-capable device. The progress bar counts seven milestones — the mounted page, decoded harbour and portrait images, three fonts as a group, model and renderer download, the live portrait’s first frame and the first silk frame. A failed step leaves its part of the bar empty and lets the visitor continue with the available artwork. The monogram gets 1.12 seconds to draw on a warm cache. Pointer or keyboard input and scrolling skip the opening. After mount, a 3.5-second limit lets the page open while a late model finishes. A failed page import or a 14-second stall offers a reload and a PDF link. Direct chapter links and reduced motion skip the curtain.
- As the curtain parts after a successful load, the site prepares the glass, stage, device and selected film. The video stays paused at the start until the stage is visible. Each chapter can prepare the next one, including the mobile or desktop studio shot, paper maps and dawn artwork. Direct links, reduced motion and browsers reporting a data saver preference keep the usual on-approach loading. See `components/entrance.ts` and `components/useChapterPreload.ts`.
- On the portfolio and résumé, vertical mouse and trackpad input shares a single GSAP tween. Small movements settle quickly. Reversing direction cancels the previous movement. Outside the opening transition, touch and keyboard navigation stay native. Zoom and scrolling inside dialogs stay native throughout. The optional bundle only loads when motion is enabled and a fine pointer is available.
- The portrait holds for the first fifth of a screen. Continue down past the Java and TypeScript pins to the fluted glass. A swipe from the portrait hands off once “Selected Work” is readable, the finger is lifted and scrolling has settled for 140 ms. Touching the glass to stop a flick holds the scene until release. The opening continues from the visible position, even if the glass has already started to part. Wheel input and drags intercepted near the title can hand off directly on the full lettering.
- Once the title is readable, Page Down hands control to the same animation as a swipe. A full entrance gives the lettering 1.3 seconds of light before a 2.08-second fade and reveal. Arriving partway through the fade shortens the reading time. The title, glass and swallow move while the page holds still. It follows changes in viewport height and moves the document at the end, retrying once if the browser ignored the jump. Approaching the title from below returns to the portrait the same way. The rest of the gesture cannot restart the animation or skip the first film. Escape releases the scroll lock, and links, focus changes and the motion preference take priority. If the visitor stops the animation, the arrow on the title goes straight to the stage. A still covers missing WebGL, shader failure and context loss.
- **Ask Patrick** stays at the bottom as the visitor scrolls. It folds into a single chat button on narrow screens and in the reading sections. On wide screens, hovering over the compact bubble reveals its name. Clicking the glass opens the composer, and minimising it preserves an unsent draft. Try “What has Patrick built in Java?”, “the second one” or “點用螢幕取字？”. A project opens its film or case study. GitHub icons lead to public repositories. Escape minimises the conversation and the reset button clears it.
- Tap either cheek to make Patrick lean back, grin and flash a peace sign, then sit straight again. Drag a cheek for a pinch, or tap the glasses to take them off or put them back on. The portrait only poses on cue and stays still as the visitor scrolls. Use Enter or Space on a focused control. Only product devices rotate. Drag them, use the arrow keys or press Home to reset their angle.
- **Code stickers** accepts up to three language badges. Tap one to place or peel it, or drag it onto the forehead or a cheek. The link in the sheet finds matching work. With reduced motion or without WebGL, a tap briefly shows a still of the same pose. Visitors can change glasses, place stickers and use the video timeline and chapters.
- **After hours** follows Patrick at his desk. The eight-second loop loads near the section, pauses offscreen or behind a dialog and offers manual play if autoplay is blocked. Reduced motion starts with a still. The nearby link opens the full text capture demo.
- The swallow lands on the lapel, over the stage, among the language pins, on the index ribbon, at the desk, beside the career heading and on the seal. Click the seal to open the contact card.
- When motion is enabled, the opening prepares the 3D device and lights without fetching a film. Playback waits for the glass to clear. The camera follows each film’s three steps. Dragging or using an arrow key takes over until the next selection. Home and the reset button bring the device back to a front view. Pausing motion leaves the video controls available.
- In **Experience**, the front board and flyleaves turn around the spine. A tap skips the opening, and reduced motion shows the open book directly. Open an employer to see the role, highlights and related systems. The cover date follows the red bookmark. The compact layout keeps the dates on the pages.
- The Java pin opens the Adobe AEM case at Omniwe. The TypeScript pin opens matching work. The smaller badges include React and filter the index by technology.
- Open **All projects** to search in both languages. The index starts on All with eight projects per page. Readers can expand the full list or filter by employer, independent work and academic work. The featured order in `content/projects.ts` prioritises recent commerce and operations work. Entries without shareable footage open a written case study. Eight personal projects link to public GitHub repositories.
- Use `/?lang=zh#work/pos` for a written case study or `/#work/notchhub` for a product film. Older links to pickup, production forecasting, product publishing and social modules open the merged projects. The original `#work/donut` link still opens the planning system. Use **CC** to toggle the current language’s captions and the chapter controls to jump to a specific action. **Try demo** starts an independent example with sample data. Closing it clears the session.
- Command-K or Control-K opens search. **Résumé** opens the printable page at `/resume` with links to each employer’s selected systems and language filters such as `/?lang=zh#skill/C%2B%2B`. The two single-page A4 PDFs link to the public portfolio through project links and a QR code. The routes `/privacy` and `/terms` retain the Nexus app policies.

## Materials and lighting

The résumé at `/resume` keeps the original harbour cover and portrait lighting. On the homepage, only the book, letter, envelope and two faces of the visiting card use the new paper stock. The card can open independently from search. Its white QR area stays above the light pass.

| Local material in `public/media/` | Source | Use |
| --- | --- | --- |
| `paper-height.webp` | [ambientCG Paper 001](https://ambientcg.com/view?id=Paper001), 1K displacement estimated from colour | Paper grain and relief |
| `leather-height.webp` | [Leather Red 02](https://polyhaven.com/a/leather_red_02) by Rob Tuytel, 1K displacement | Book binding |
| `velvet-height.webp` | [Velour Velvet](https://polyhaven.com/a/velour_velvet) by colormass and Rico Cilliers, 1K displacement | Curtain and pin display |
| `walnut.webp` | [Smoked Walnut Veneer](https://polyhaven.com/a/smoked_walnut_veneer) by Jenelle van Heerden, 1K diffuse | Writing desk |

Each WebP is served locally under CC0. See the [ambientCG licence](https://docs.ambientcg.com/license/) and [Poly Haven licence](https://polyhaven.com/license). The bundled maps use widths of 768, 768, 384 and 896 pixels respectively.

`components/useLighting.ts` loads materials near their chapters and pauses continuous effects outside the viewport, behind dialogs and in hidden tabs. The moving light on the book and envelope uses local surface normals in `components/scene/relief.frag.glsl`. Keep the paper coordinates and folds aligned with `styles/career.css` and `styles/profile.css` when changing the layout. The underlying HTML, texture and controls remain usable with reduced motion or without WebGL. Device lighting uses the existing player clock, leaving screens and captions independently readable.

## Update content

| Change | Source |
| --- | --- |
| Profile, employers, career, skills and education | `constants.ts` |
| System types, benefits, employer credits, public links and chapter captions | `content/projects.ts` |
| Reel captions, SRT and WebVTT | `content/captions.ts` |
| Public answers and bilingual aliases | `content/answers.ts` |
| Allowed reply choices and server-side DeepSeek integration | `content/chatChoices.ts`, `api/chat.ts`, `server/deepseek.ts` |
| Sample products and post metrics shared by the films and interactive examples | `content/launch.ts` |
| Loading sequence, chapter transitions and language pins | `components/entrance.ts`, `components/usePassage.ts`, `components/Hero.tsx`, `styles/transitions.css`, `components/Languages.tsx` |
| Fluted glass, product camera cues and the career book | `components/Harbour.tsx`, `components/scene/harbour.ts`, `components/scene/shots.ts`, `components/Career.tsx` |
| Portrait, gaze, gestures, lighting, silk and device geometry | `components/scene/` |
| Language badges and face placement | `content/stickers.ts`, `components/StickerBook.tsx`, `components/scene/decals.ts` |
| Swallow flight and landing positions | `components/Journey.tsx`, `components/scene/swallow.ts`, `styles/journey.css` |
| Studio loop, playback controls and text capture link | `components/Profile.tsx`, `styles/profile.css` |
| Interactive examples | `components/demos/` and `components/Demo.tsx` |
| Screen compositions and showreel | `studio/films/` |
| Public fonts, QR, stills, films and downloadable résumés | `public/` |

Keep each project ID stable so shared links and résumé links still work. Use the employer as the primary credit and add the client separately when applicable. POS and CRM belong to Omniwe. Only add links to repositories that are already public. When changing the domain, update the portfolio URL in `constants.ts`, the QR in `public/qrcode.png`, the social metadata in `index.html` and both PDFs.

Each of the 16 product films has three four-second chapters. Give each film ID a camera track in `components/scene/shots.ts`. Each cue specifies horizontal aim, vertical aim and how far to move in. Keep the action readable through each hold and check the device edges with the camera tests.

Six workplace demonstrations use reconstructed interfaces with sample records. Ten personal demonstrations use real app interfaces from two screen recordings and eight sets of stills. The notch shelf and developer tool use native views with prepared examples. The pointer, magnification and example actions guide the viewer. The 30-second reel features ten systems. The captions over the device preview match the bilingual tracks embedded in each MP4. Edit the captions alongside the relevant project, then rebuild its movie.

The subtitle recording uses the app’s interface and a sample clip processed by local Whisper. The edit reveals each recorded cue and its timeline segment in sequence. A test adapter handled the file picker and export destination. The OCR film illustrates Control + Shift + 2, area selection and pasting the recognised text. The twelve hands-on examples work entirely in the browser with prepared data. They never read a visitor’s desktop or audio, make bookings, issue purchases or write to business systems.

## Local production files

The private walkthrough in `studio/.private/Portfolio-tour.mp4` covers the portrait, gestures, sticker filters, portfolio Q&A, product devices, language pins, Omniwe POS, the evening studio, résumé and contact card. It uses the Chinese interface, a pointer highlight, a Chinese subtitle track and the existing soundtrack.

The two private `Patrick-Ho-Works-*.mp4` interview copies each play all 16 product films in full with chapter markers. The steps and captions are part of the picture, clear of the original UI. These silent copies work offline without a subtitle menu.

The editable portrait and its facial expressions were modelled in Blender from Patrick’s photo and a stylised concept. The timing of the hand, grin and seated movement in `components/scene/photo.ts` follows his filmed gesture. The source video stays private. The web version uses a compressed GLB and custom shaders. The stage artwork and instrumental music were generated for this portfolio. The original selfie, source résumé, reference contacts, credentials and company source code do not belong in the site.

The private studio scene is `studio/.private/Patrick-Ho-Atelier.blend`. Its camera, seated figure, fingers, code and monitor preview loop over frames 1–192 at 24 fps. The monitor links to `public/media/films/capture.mp4` by relative path. Keep that file in place when moving the Blender project. `studio/.private/Patrick-Ho-Atelier.py` builds the scene from the original portrait. The private interview copy is `studio/.private/Patrick-Ho-Atelier.mp4`. Only the two silent H.264 encodes and the WebP poster in `public/media/` ship with the site. The browser chooses one video when the scene approaches the viewport.

Blender renders the gold PH signet from the same monogram as the website. Keep the editable file `studio/.private/Patrick-Ho-Signet.blend` and the 75-frame transparent ProRes clip `studio/images/native/signet.mov` with the other production inputs. The site reuses the small still `public/media/signet.avif` on the curtain, cover and visiting card. The reel includes the animated signet.

**Keep a private backup of the production inputs.** Git ignores `studio/.private/` (Blender sources, language pin artwork, uncompressed GLB, music master and interview exports), `studio/avatar/*.py`, `studio/avatar/concept.png` and `studio/images/` (clean screen captures, artwork and portrait clip). A fresh clone can build the website with the exported media. Recreating the films or model requires the corresponding private inputs. Never publish that backup.

Install the production tools separately. Run capture and CV tasks while the development server is available on port 5176. Set `PORTFOLIO_ORIGIN` for another local port.

```sh
cd studio
bun install --frozen-lockfile
npm run model
npm run capture
npm run films -- --list
npm run films -- substudio capture reel
npm run cv
```

- `npm run model` rebuilds the private master and publishes a simplified meshopt GLB. It uses Blender 5.3 and gltfpack. Set `BLENDER` to the executable if it is outside PATH. To repack an edited master, export it to `.private/Patrick-Ho.glb` and run `npm run model -- --pack-only`.
- `npm run capture` renders six WebP fallbacks (front, three-quarter and peace-sign portraits with and without glasses) and the showreel introduction via Chrome. Append `-- --stills` to skip the clip.
- Run `node refraction.mjs` in `studio/` with Node 24 and Chrome to regenerate the WebP fallback after changing the glass shader. The closing shot of the reel uses the same shader and requires WebGL2 for rendering.
- `npm run studio` previews the Remotion compositions. `npm run films` exports all 17 H.264 MP4s and matching WebP posters to `public/media/films/`. It requires FFmpeg with AAC and cwebp. Set `CHROME_PATH` to a compatible Chrome executable or let Remotion manage its browser. Rebuild the reel after changing a featured screen or title.
- `npm run showcase -- --proof` checks every caption and exports stills for both interview copies under `.cache/guides/`. Run `npm run showcase` for 1920 × 1080 exports under `.private/`. It uses Chrome, local CJK fonts, FFmpeg and the finished public films.
- `npm run cv` uses Chrome to generate English and Chinese A4 PDFs and `public/media/social.jpg`. The PDFs link to the public domain even when generated locally. Rebuild the website after updating public media.

## Verify changes

From the repository root, run the type check, static build, API and camera tests. The offline tests use public data and project the actual device geometry at different viewport ratios.

```sh
npm run build
bun test studio/*.test.ts
npm run preview -- --host 127.0.0.1 --port 4198 --strictPort
```

With the production preview running, use a second terminal in `studio/`. The audit uses FFmpeg, ffprobe and Poppler. Chrome is the default test browser. Playwright WebKit and Firefox need the matching installed browser engines.

```sh
npm run audit
npm run check
ENGINE=webkit npm run check
ENGINE=firefox npm run check
```

With the same production preview open, `npm run tour -- --proof` in `studio/` renders a six-frame-per-second preview in `.cache/`. Run `npm run tour` to render the private 1600 × 1000 video at 30 fps using Chrome, WebGL2, FFmpeg and the existing soundtrack. Only a completed encode replaces the private copy.

The audit checks public file types, potentially sensitive content, the portrait structure and credit, PDF links, film dimensions, durations, metadata, posters and the text and timing of each subtitle track. The browser suite measures title legibility and the curtain opening time and checks the chat launcher, hover response and draft recovery. It covers continuous wheel, touch and page-key input across the title in both directions, navigation during transitions, studio playback and retry, project deep links, local and simulated DeepSeek replies, native caption playback, the portrait, sticker placement, keyboard access, wheel direction changes and boundaries, motion preferences, search, employer links, film controls, failure recovery, mobile layouts, policy routes, the built résumé layout and PDF downloads. Chrome also runs touch gestures, the twelve interactive examples and selected axe checks. Failure screenshots stay under the ignored `studio/.cache/`.

## Hosting and privacy

Publish only the `dist/` build on static hosting. Configure SPA rewrites for the routes above. On Vercel, `vercel.json` supplies these rewrites and response headers, including same-origin media restrictions. Other hosts need equivalent headers. The WebAssembly policy permits meshopt decoding. Keep `studio/` out of deployments.

The product demos include visible attribution and owner metadata. Public files can still be downloaded and playback can be recorded. Keep confidential material outside the public site or behind server-side authorisation. A public source repository also exposes the portfolio code committed to it.

### Portfolio chat

The widget holds up to twelve exchanges in memory. Opening it checks `GET /api/chat` for availability. Static hosting and local Vite previews use the in-browser answers. For DeepSeek on Vercel, set the server-only environment variable `DEEPSEEK_API_KEY` on this personal project for Production, then redeploy. Never prefix it with `VITE_`. No legacy GPT variables are read.

With DeepSeek configured, the composer identifies the service. A question started before that notice remains local. For eligible questions the browser sends the current question, language and prior public project IDs to the same-origin endpoint. The endpoint sends only that question and relevant public facts to DeepSeek. It discards client-provided assistant text, limits requests to 24 per minute per function instance and times out after 5.5 seconds. This limit does not cap account-wide spending.

The model can select a published project, a view of its content or a fixed refusal. The server and browser validate that selection independently. Invalid replies, errors and timeouts keep the public lookup available. The visible text appears progressively with a skip control. Reduced motion shows the full answer immediately. Closing cancels an outstanding browser request. Clearing the conversation also discards the local history.
