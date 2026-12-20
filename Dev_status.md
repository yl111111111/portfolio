# V0.7
Implemented: white canvas, grouped continuous scroll, desktop and mobile navigation, inline independent expansion, large click targets, FLIP reflow, multiple media, optional Vimeo player, reduced motion, local JSON fallback. Sample assets only. No actual pouch opening, final typography, Google Forms/Apps Script sync or deployment. This is a UX prototype, not final assignment submission.


## V0.7.1
Removed the desktop project sidebar and its JavaScript dependencies; retained the fixed top navigation and existing mobile project selector. Centered the gallery across the available width. Browser rendering not tested.

## V0.7.2
Added a floating All Works constellation with direct links to inline expanded projects. Existing sample covers retained; browser rendering not tested.


## V0.8
Rebuilt the All Works opening as one space: works float in three depth layers (Zero Gravity) and, as the visitor scrolls, the same elements move into an aligned grid (Gravity Alignment). Scroll is never locked; scrolling back returns the works to the float.
Added from the V0.8 proposal: orbit curves that straighten into the grid's row guides and then fade (idea 1), background light that takes the colour of the hovered work (idea 2; optional `tint` hex in projects.json, otherwise sampled from the cover when the site is served over http), pearl dust that settles onto the row guides (idea 3), and category gravity on the top navigation: the chosen category's works come forward, the rest recede, then the page moves and the section's works arrive (idea 5).
Temporary colour-test switcher (A ice / B silver mist / C clear lime / D pearl iris, the default) at the bottom left; remove it once a set is chosen. Colours and typefaces are not final.
Reduced-motion users see the aligned grid directly. Three sample entries were added to projects.json/projects.js to fill the space (visual-02, digital-02, product-03); replace or delete them.
Checked in headless Chrome at 1440x900 and 390x844 (float, mid-alignment, aligned, hover, category gravity, colour set B, reduced motion). Not yet checked on a real phone or in Safari.

Reference pass (cool, pearl/chrome references): set D pearl iris (cool silver-white with pale periwinkle and ice light), soft pearl orbs behind the works, dotted orbit rings with a small satellite around the near works, fine monospace callouts (index and category only, no invented data; hidden on phones). All fade out during alignment.

Holo pass (second reference set): colour set E holo aura is now the default: soft iridescent aura light (lavender, pink, butter, mint, ice) behind the works, holographic rims on the pearl orbs, a slowly turning sphere of pigment dots around the nearest work that later settles onto the row guides with the rest of the dust, and HUD corner brackets around the near and mid works. Orbs and aura calm down as the grid aligns. Note: the proposal excluded rainbow gradients and purple; set E deliberately loosens that at the designer's request. Sets A-D remain for comparison.

Chart pass (third reference set, replaces holo as default): sets F (red point) and G (blue point) are monochrome with one point colour. Dense technical layer drawn in code: dot grid with a coarse line grid, crosshair through the nearest work, seven concentric rings (alternate dashed), a slowly turning tick ring, a point-colour arc and satellite, a chart label with the work's real index and title, a ruler along the bottom edge, and grey pigment dots forming a sphere. Callout squares, nav underline and orbit satellites take the point colour. All of it fades as the grid aligns. Sets A-E stay in the switcher for comparison.

Pouch intro: on the first visit in a browser session the page opens on the pouch image; after a short pause the zipper line opens as a slit, the camera pushes through it and the works' space comes into focus behind (about 1.6 s). Any wheel, touch, click or key skips it at once; there is no skip button. Not shown again in the same session, with reduced motion, or when the page is opened on a project, category or About link. Uses the old sample assets/objects/pouch.webp; set INTRO.src and the opening position INTRO.ox/oy in js/main.js when the final pouch image or video is ready.

Depth pass: in the chart sets the edges of the space darken slightly (vignette) and a large grey planet with a giant dashed orbit sits off the bottom-right corner (CSS only, no image). Both respond a little to the mouse and recede as the grid aligns.

Direction test: added set H (graphite deep space: dark charcoal, not black, light lines, moon-lit planet) and set I (horizon: bright, almost no chart lines, a vast planet limb with an atmospheric glow along the lower half). F stays the default until a direction is chosen.


## V0.9
Planet Makeup concept objects (Orbit Palette, Saturn Compact, Moon Highlighter, Venus Gloss, Mercury Lipstick) replace the weak sample objects: transparent WebP in assets/objects/planet-*.webp, entered in projects.json as Production projects labelled "Concept / 2026" with a tint each; the Orbit Palette entry also carries all five images. Motion, Digital and Visual sample entries are kept until real work exists.
3D background drawn with plain canvas 2D projection (no library): a perspective floor grid, about 1300 depth-scaled stars (520 on phones), four orbit rings in 3D around the nearest work with point-colour satellites, and a far shaded planet whose ring passes behind and in front of it. The camera turns slightly with the mouse, drifts slowly and dollies forward as the visitor scrolls; everything fades as the grid aligns. Replaces the CSS planet, the 2D concentric rings and the pearl orbs. Works in every colour set; set H (graphite) reads most like deep space.
Checked in headless Chrome at 1440x900 and 390x844. Not yet checked in Safari or on a real phone.

V0.9b: only the five Planet Makeup objects remain as works (old Motion, Digital and Visual samples removed; those categories reappear in the menu as soon as projects.json has entries for them). The far planet, dot grid, crosshair, tick ring, dotted item orbits and corner brackets are gone. The 3D layer is now a fixed canvas behind the whole page: floor grid, about 800 stars (380 on phones) and the 3D orbit rings; the camera moves forward with page scroll, so the category sections below sit in the same space. Rings fade out after the opening; floor and stars stay at half strength under the content. Works tilt slightly toward the mouse and cast a soft floor shadow that shrinks as they rise. Section images sit directly on the space (no card background). Header is translucent.

Dark default: set H (graphite, background #1b1c21) is now the default, with a soft glow at the horizon of the floor and darker corners drawn in the 3D layer. The switcher still offers the other sets.

Photographic space (no Higgsfield): assets/space/nebula.webp (2880x1800, 124 KB), nebula-m.webp (phones) and haze.webp were rendered in code (domain-warped noise nebula with dust lanes, about 470,000 stars with a realistic brightness spread, a few soft diffraction spikes, film grain). In dark sets they sit as two fixed layers behind the 3D canvas and move at different speeds with the mouse and page scroll; the canvas floor grid and stars are dimmer on top of them. The renderer source is not part of the site.

Object colour grade: the five planet-*.webp files are now graded for the dark space (cooler white balance, about 10% lower exposure, softer highlights, slightly less saturation, a cool ambient tint toward the bottom and a soft cool rim light stronger on the left, facing the nebula band). The ungraded files are kept in assets/objects/original/.

## 1.0 — real-time 3D landscape
The background is now a live 3D scene made with three.js (js/scene3d.js; editable source in js/src/scene3d.js, bundled with esbuild). It is a rocky valley in fog under a moon, with rocks, floating motes, moonlight shadows, a soft light pool under the objects, bloom, vignette and grain. The camera walks down the valley as the page scrolls and follows the mouse a little. Only the dark sets use it; if WebGL is missing, the 0.9 photo background is shown instead.

## 1.1 — works inside the 3D space
Each work now has a place in the 3D valley (ANCH table in js/src/scene3d.js). main.js takes each picture's screen position and size from that 3D point (window.SPACE3D), so the works move with the camera, shrink with distance and fade a little in the fog. Each work has a soft halo and its own light in its tint colour that lights the ground under it; these fade out as the works line up into the grid. The single central light pool and the CSS floor shadow were removed.

## 1.2
- Production in the top bar opens a menu with each work (picture + name); a click opens that work.
- Each opened work lists its planned sections (Concept & Story, Package Design, Detail Page, SNS Campaign, Motion) marked "Coming soon". Change them per work with a "sections" list in projects.json: [["Title","note","status"],...].
- Works in the Production grid are smaller (3 per row, padded); the lined-up grid in the first screen is 20% smaller.
- Mouse: a moonlight torch lights the ground where you point and brightens nearby works; a pearl dust trail; a small orbit cursor that grows with "View" over works (js/cursor.js). Off on touch screens and with reduced motion.
- The pouch intro is replaced by a 3D intro: the camera comes down from the stars and the works switch on one by one (once per visit; any scroll, click or key skips it).

## 1.3 — night-lit objects
The five planet-*.webp files are new night-lit renders (dark reflections, cool rim light, inner glow), cut from the transparent PNGs with clean edges. The 1.2 objects are in assets/objects/previous/.

## 1.4
- Production is now a list of project cards: big number, title, type, one-line concept, small object and the planned sections as tags. data/projects.json has new "concept" and "type" fields.
- The ground is now a cosmetic planet surface: pale pearl powder dunes with fine wind ripples and twinkling glitter, half-buried pearls and chrome pebbles that reflect the sky, in place of dark rock.

## 1.5
- Inside a project: only that product's own picture (the other products were removed from its media), then five empty dashed frames for the planned sections, each with "Coming soon".
- Pearls, chrome balls and pebbles removed from the ground; only the powder dunes and glitter remain.

## 1.6 — structure rebuilt around the V16 brief
- main.js and style.css rewritten; the colour test switcher, pouch intro, callout tags and chart decorations are gone (graphite colours kept, not final).
- First screen: title block (INNER SPACE / Beauty & Content Design Portfolio / Beauty in its own orbit.) bottom-left, Orbit Palette as the visual centre, others at different depths, names and categories under each object, no intro.
- Scrolling flies the same objects into their places in Selected Works (each with its own delay, curved path and turn); the camera moves forward only in this stretch and then stays calm and dimmer for viewing.
- Selected Works is an editorial list with five alternating layouts instead of cards; the old Production card list and repeated images are removed.
- Project view (one click) with Satellite / Unfold / Motion opening motions, details, next project and all works; Works menu by category; current place shown in the top bar; Home everywhere; Esc and arrow keys.
- Focus Light on hover (3D light and glow). Low-end/data-saver fallback without 3D, ?lite to test it; Reduced Motion support; mobile layouts.
- projects.json: new fields (object, interaction, media roles/orient, details, sections, visibility, featured, order); two draft examples (UI, Motion) visible with ?drafts=1.
- Fixed: glitter shader was not compiling since 1.4.

## 1.7
- The project now opens inside the page (below the works) instead of a fixed layer, so the page scrolls anywhere at all times.
- Clicking any empty part of an open project (or its main picture) closes it and scrolls back to that work. Button renamed "Back to works".
- Selected Works is a calm, airy grid again (like 0.8): five across, alternate works lower, small objects, number, title and category only.
- Smaller project view (title, main picture, text), more space between parts.
- Floating captions keep their size while the objects scale.

## 1.8 — process content
- Each product now has a "Studio render" satellite (the first render before relighting) and a Process row. Orbit Palette shows six steps: first object, orbit structure, pearl and frosted glass, planet textures, one product one planet, final.
- Process images are crops of ChatGPT screenshots (assets/process/p1-p5), so their bottoms are cut. Replace them with the original downloads under the same names for clean versions.
- In projects.json, media items with "group":"process" go into the Process row in order, with "role" as the title and "caption" as the note.

## 1.9
- Top bar: the Works menu is gone; each work name is a direct link (the open one is marked), then About. On phones the names sit in a second row that scrolls sideways.
- Below an open project, every other work follows as a large object with its name and concept, alternating left and right; click to open it.
- Cursor: a soft light follows the mouse, and dust and four-point stars scatter behind it, flutter and drift down (js/cursor.js). Off on touch screens and with reduced motion.

## 2.0 — assignment requirements (P-실무 프로젝트)
- project.html and about.html are real pages now (same main.js, data-page attribute). project.html?id=… shows one work with prev/next, the other works below, and links back to index.
- Detail fields from the form: subtitle, overview, design concept, process, tools, role, year, https link, video note; empty fields are hidden. Layouts A (visual gallery), B (editorial), C (case study) change the order of the parts.
- Category filter above Selected Works (shown when there are 2+ categories). Image zoom (click, Esc, ×). Vimeo player with the professor's URL check and 16:9 / 9:16 / 1:1 ratio, no autoplay.
- data/site.js for About text and contact links. .nojekyll added.
- scripts/Code.gs + appsscript.json: form submit trigger, menu (full sync, connection test, setup), web copies of images, public works only, merge with data/projects.manual.json, one commit through the Git Data API (no change if a step fails), deletion of images of removed or private works, Git SHA comparison to skip unchanged files, status column and log sheet, token only in Script Properties. Tested with a simulated sheet/Drive/GitHub (not yet with real accounts).
- README rewritten in Korean with form questions, GitHub Pages, token, Apps Script and Vimeo steps and a checklist of what was and was not verified.

## 2.0.1
- Process pictures are shown whole (contain, no crop).
- About filled from data/site.js: LEE YOON, Beauty Content Designer, short intro, focus, education, tools. Contact stays hidden until added.

## 2.0.2
- First screen: each floating object hangs at its own angle (tilt plus a lean towards/away and a turn, FLOAT_TILT in main.js), sways slowly and follows the mouse a little; all angles return to 0 as the works line up. Names stay upright and readable.

## 2.0.3
- Cursor: the four-point stars and the big light are gone. Now a fine pearl dust: tiny specks in soft pearl tints (white, rose, silver, champagne) that fade in and out and float up a little, plus a few large out-of-focus discs for depth.
- Background stars are soft round points of many sizes with a slow twinkle (a few brighter ones with a faint halo), drawn with added light, instead of square dots.

## 2.0.4
- Floating objects keep only an in-plane tilt (no lean towards/away), so the flat pictures never look like cards.
