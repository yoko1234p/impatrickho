# Patrick Ho · Portfolio

A bilingual portfolio built with React, TypeScript, Vite and Three.js. Patrick’s 3D portrait overlooks Hong Kong harbour. Scrolling opens a theatre where each featured system plays on a phone, tablet or laptop. The project index covers 24 commercial systems, 20 personal projects and two academic projects. Company work comes first.

## Run locally

Use Node 24 with Bun 1.3. The website uses the public, pre-rendered media. The optional production tools live separately in `studio/`.

```sh
bun install --frozen-lockfile
npm run dev -- --host 127.0.0.1 --port 5176 --strictPort
```

- Open `http://127.0.0.1:5176/` for English or `http://127.0.0.1:5176/?lang=zh` for Traditional Chinese. Sound starts off. The pause button and the system’s reduced motion preference suppress automatic motion.
- Drag Patrick sideways to turn him. Tap to wink. On either the portrait or a device use the left and right arrow keys to rotate and Home to reset. Enter and Space activate the focused button. The device timeline and chapters work without WebGL.
- Open **All projects** to search in both languages. The index groups systems by employer, independent work and academic work. Entries without shareable footage open a written case study. Ten personal projects link to public GitHub repositories.
- Use `/?lang=zh#work/pos` for a written case study or `/#work/notchhub` for a product film. The original `#work/donut` link still opens the planning system. **Try demo** starts an independent example with sample data. Closing it clears the session.
- Command-K or Control-K opens search. **Résumé** opens the printable page at `/resume`. The routes `/privacy` and `/terms` retain the Nexus app policies.

## Update content

| Change | Source |
| --- | --- |
| Profile, employers, career, skills and education | `constants.ts` |
| Titles by system type, credit, public links and film chapters | `content/projects.ts` |
| Portrait, gaze, gestures, lighting, silk and device geometry | `components/scene/` |
| Interactive examples | `components/demos/` and `components/Demo.tsx` |
| Screen compositions and showreel | `studio/films/` |
| Public fonts, QR, stills, films and downloadable résumés | `public/` |

Keep each project ID stable so shared links and résumé links still work. Use the employer as the primary credit and add the client separately when applicable. POS and CRM belong to Omniwe. Only add links to repositories that are already public. When changing the domain, update the portfolio URL in `constants.ts`, the QR in `public/qrcode.png`, the social metadata in `index.html` and both PDFs.

The 21 product films each have three four-second chapters. Four company workflows are reconstructions with sample records. The 17 personal films show real application interfaces through four recordings and 13 screenshot sequences. Some captures use sample data or simulated services, including the subtitle editor. The 30-second showreel features ten systems. The ten interactive examples run entirely in the browser, without real bookings, purchases, AI processing or cloud writes.

## Local production files

A private walkthrough in `studio/.private/Portfolio-tour.mp4` shows the Chinese interface, the character, three devices and the Omniwe case study. It was captured frame by frame in Chrome with a pointer highlight and the site soundtrack. It is separate from the public product showreel.

The editable portrait and its facial expressions were modelled in Blender from Patrick’s photo and a stylised concept. The web version uses a compressed GLB and custom shaders. The stage artwork and instrumental music were generated for this portfolio. The original selfie, source résumé, reference contacts, credentials and company source code do not belong in the site.

**Keep a private backup of the production inputs.** Git ignores `studio/.private/` (Blender file, uncompressed GLB and music master), `studio/avatar/*.py`, `studio/avatar/concept.png` and `studio/images/` (clean screen captures, artwork and portrait clip). A fresh clone can build the website with the exported media. Recreating the films or model requires the corresponding private inputs. Never publish that backup.

Install the production tools separately. Run capture and CV tasks while the development server is available on port 5176. Set `PORTFOLIO_ORIGIN` for another local port.

```sh
cd studio
bun install --frozen-lockfile
npm run model
npm run capture
npm run films -- --list
npm run films -- nexus reel
npm run cv
```

- `npm run model` rebuilds the private master and publishes a simplified meshopt GLB. It uses Blender 5.3 and gltfpack. Set `BLENDER` to the executable if it is outside PATH. To repack an edited master, export it to `.private/Patrick-Ho.glb` and run `npm run model -- --pack-only`.
- `npm run capture` renders two WebP fallbacks and the showreel introduction via Chrome. Append `-- --stills` to skip the clip.
- `npm run studio` previews the Remotion compositions. `npm run films` exports all 22 H.264 MP4s and matching WebP posters to `public/media/films/`. It requires FFmpeg with AAC and cwebp. Set `CHROME_PATH` to a compatible Chrome executable or let Remotion manage its browser. Rebuild the reel after changing a featured screen or title.
- `npm run cv` uses Chrome to generate English and Chinese A4 PDFs and `public/media/social.jpg`. The PDFs link to the public domain even when generated locally. Rebuild the website after updating public media.

## Verify changes

From the repository root, run the type check, static build and API tests. The tests use fake credentials and a stub provider.

```sh
npm run build
bun test studio/chat.test.ts
npm run preview -- --host 127.0.0.1 --port 4198 --strictPort
```

With the production preview running, use a second terminal in `studio/`. The audit uses ffprobe and Poppler. Chrome is the default test browser. Playwright WebKit and Firefox need the matching installed browser engines.

```sh
npm run audit
npm run check
ENGINE=webkit npm run check
ENGINE=firefox npm run check
```

The audit checks public file types, potentially sensitive content, the portrait structure and credit, PDF links, film dimensions, durations, metadata and posters. The browser suite covers the portrait, keyboard access, motion preferences, search, employer links, film controls, gestures, failure recovery, mobile layouts, policy routes and résumé downloads. Chrome also runs the ten interactive examples and selected axe checks. Failure screenshots stay under the ignored `studio/.cache/`.

## Hosting and privacy

Publish only the `dist/` build on static hosting. Configure SPA rewrites for the routes above. On Vercel, `vercel.json` supplies these rewrites and response headers, including same-origin media restrictions. Other hosts need equivalent headers. The WebAssembly policy permits meshopt decoding. Keep `studio/` out of deployments.

The public films include visible attribution and owner metadata. Public files can still be downloaded and playback can be recorded. Keep confidential material outside the public site or behind server-side authorisation. A public source repository also exposes the portfolio code committed to it.

The assistant defaults to local lookup. Only visitors who opt in send messages to the optional Vercel function. Switching modes clears the conversation. The function reads `GPT_API_KEY`, `GPT_API_BASE_URL` and `GPT_API_MODEL` on the server. Never prefix provider credentials with `VITE_`. Static hosting and deployments without a key keep local lookup. The function validates roles and lengths, caps bursts per instance and returns generic errors. Set service-wide spending limits and rate limits before enabling a public provider.
