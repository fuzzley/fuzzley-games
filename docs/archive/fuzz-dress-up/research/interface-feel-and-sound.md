# Interface, feel, sound and accessibility of dress-up games

Researched on 2026-12-01 from web sources only: W3C standards pages (WCAG 2.2
Understanding documents, ARIA Authoring Practices), MDN, design-system guidance
(Material Design 1, Samsung One UI), Nielsen Norman Group, developer interviews
(Apple on Pok Pok Playroom, Motionographer on Toca Boca, Game Developer on a
pre-school game's audio), Picrew's support pages, and search listings for
forum threads, wikis, guides, studies and FTC guidance. All source code, art
and audio were skipped: no repositories, asset packs or game files were opened
and no video or audio was played. A fact tagged "(listing)" comes from a search
result's summary, not from the page itself, and should be checked before it
carries weight. Sites that refused or came back empty: the web.dev share-files
pattern URL (404), Material Design 2's sound page (only its title loaded), and
GamesBeat's Toca Boca piece (the interview is an untranscribed video). Not
read: the GDC Vault talk on The Sims 4 creator, Game UI Database, the official
Material 3 motion pages, the full FTC COPPA FAQ, the full Radesky paper, and
the APG tabs, grid and list box pages. Budget used: 21 searches and 18 page
fetches. Sections 1 to 7 each end with what was not found.

## 1. Layout patterns of dress-up games and character creators

- **Options beside the character (Gacha Club).** One guide puts the options at
  the left of the home screen in categories named Presets, Body, Head, Clothes,
  Props, Pet and Objects, each with sub-categories. The fan wiki describes
  buttons beside the character for swapping characters, hiding the interface
  and zooming, and ten character slots on the main screen. The accounts
  differ, so the layout may vary by version. [Gacha Club guides (listing)]
- **Color on nearly every item; lost work the loudest complaint.** The store
  page says the color of almost every item can be changed. Several store
  reviews say an unsaved character disappears when the app closes or crashes
  mid-edit. [App Store: Gacha Club (listing)]
- **Picrew: canvas, layers, controller.** Picrew's glossary describes a canvas
  where the combined items show, layers that make it up, and a function that
  moves a part left, right, up or down within limits set per part. A dress-up
  ("Kisekae") maker lets the player pick parts; a Random maker has Start and
  Complete buttons. [Picrew support: basics (listing)]
- **The Sims 4: the body is the control.** The GDC session abstract says
  direct manipulation lets players shape a Sim by "tugging and pulling" on the
  character. An EA developer said earlier games "had to rely on a lot of UI
  and menus", and EA's patent says direct manipulation is simpler than sliders
  and removes long menus and sub-menus. [Sims 4 creator sources (listing)]
- **Animal Crossing: saved outfits ring the character.** At a wardrobe, "Edit
  Wand Outfits" shows eight outfit slots around the character; the wand later
  opens an outfit wheel, and one pick changes the whole outfit. [ACNH guides
  (listing)]
- **Roblox: category browsing, and what goes wrong.** Roblox described its
  2017 redesign as browsing and swapping between categories. Forum reports
  since describe choppy or delayed feedback on every tap, seconds to switch
  tabs on a budget phone, and categories that fail to show when a sub-section
  is scrolled sideways. [Roblox avatar editor reports (listing)]
- **Tabs: icons versus words.** In a catalog mockup review a commenter worried
  that icon-only tabs are not descriptive enough and that tabs which expand on
  hover are harder to hit; for an overflowing tab row, a commenter preferred
  arrow buttons to scrolling. Toca Boca goes the other way on purpose: its
  apps are called "word-free" (its CEO's reasons are in a video that was not
  readable). [Roblox DevForum: catalog mockup (listing)] [GamesBeat: iPad
  toys]
- **Player critiques of creators.** A grayscale dark theme made default,
  selected, completed and unavailable states hard to tell apart. Sliders hide
  how many options exist; color works better as a visible palette than as
  slider steps; a palette for hair but a slider for skin is inconsistent.
  [Demiplane forum (listing)] [Medium: Mass Effect creator UX (listing)]
- **Few things on screen.** Toca Boca designs for older, low-end devices,
  which limit how many things can show at once. [Motionographer: Toca Boca]
- **Not found.** Screen-by-screen descriptions of Mii Maker or Mii Studio,
  Memoji, Bitmoji, Zepeto, Infinity Nikki, Dress to Impress and Toca Boca's
  dress-up scenes; items shown at once; paging versus scrolling; where
  randomize, undo, reset, save and camera sit; Game UI Database notes.

## 2. Wearing an item: tap versus drag

- **Which games use which.** Animal Crossing tries an item on by selecting it,
  and its fitting room lets the player try before buying and buy a whole
  outfit at once. Gacha Club previews each option on the character as the
  player steps through a list. The Sims 4 is the main named case of dragging
  on the body. [ACNH guides (listing)] [Gacha Club guides (listing)] [Sims 4
  creator sources (listing)]
- **Children: tapping is reliable, but dragging may be expected.** Mouse
  studies with children found point-and-click faster than drag-and-drop with
  equal or fewer errors; pen dragging on a tablet was worse than mouse
  dragging; children aged two to four at first press or drag hard and slowly.
  Yet most pre-kindergarten touch apps use only tap and drag, and one pilot
  study suggests children now expect drag-and-drop. None of these studies used
  a dress-up game. [Children and touch studies (listing)]
- **Offer more than one way.** NN/g describes a children's app where a truck
  moves by a big arrow button, by dragging it, or by tapping the far side of
  the screen, and recommends targets of at least 2 cm by 2 cm for young
  children. [NN/g: Children's physical development (listing)]
- **Drag on touch has a real cost.** The finger hides the object and its
  feedback; long drags tire the hand and can run out of room; imprecise drops
  cause retries; taps, scrolls and grabs must be told apart by a short delay.
  NN/g advises drag and drop on touch only when testing shows users expect it
  and nothing cheaper will do. [NN/g: Drag and drop]
- **What good drag feedback looks like.** A lifted look for the grabbed object
  (shadow, slight offset or tilt); drop zones active a little outside their
  visible edge ("magnetism") with a highlight; at least 1 cm by 1 cm of free
  space around a draggable thing; a haptic bump on grab and on entering a
  drop zone. [NN/g: Drag and drop]
- **WCAG 2.5.7 Dragging Movements (AA).** Anything done by dragging must also
  be doable with a single pointer without dragging, unless dragging is
  essential. Tapping the destination, or selecting an item and then choosing
  where it goes, both count. A keyboard path alone does not satisfy it.
  Native browser scrolling is exempt; scrolling a page builds for itself is
  not. [W3C: Understanding SC 2.5.7]
- **WCAG 2.5.1 Pointer Gestures (A).** Multi-finger and path-based gestures
  (pinch, a flick that must be straight and fast) need a single-point
  alternative such as a tap or a button. [W3C: Understanding SC 2.5.1]
- **WCAG 2.5.8 Target Size, Minimum (AA).** Targets are at least 24 by 24 CSS
  pixels, or smaller with spacing so that 24-pixel circles centered on them do
  not overlap. The enhanced criterion 2.5.5 uses 44 by 44. The page did not
  state 2.5.5's level; that it is AAA is general knowledge, not read here.
  [W3C: Understanding SC 2.5.8]
- **Not found.** For each named game: whether a new item replaces or stacks
  with the one in its slot, and the gesture that takes an item off, including
  for Toca Boca, Picrew and Dress to Impress.

## 3. Feel

- **A toy, not a game.** Toca Boca says it makes "digital toys" and does not
  decide how they are played: no rules, scores, timers or levels, and "the
  only goal is to play". [Toca Boca descriptions (listing)]
- **Deliberately imperfect, hand-made motion.** Toca Boca's developers say
  there is "always a weird, quirky element" and things "shouldn't be too
  perfect"; they make animation mood boards early. Pok Pok Playroom aimed for
  a "tactile, handmade toy" with thousands of hand-drawn animations where
  "everything could jitter a little bit". [Motionographer: Toca Boca] [Apple:
  Pok Pok Playroom]
- **Respond at once.** Samsung says feedback should answer the user's action
  instantly, which cuts unintended actions and builds trust. [Samsung One UI:
  Sound]
- **Published UI durations (Material Design 1).** About 300 ms for a typical
  phone transition; 225 ms for something entering the screen and 195 ms for
  something leaving; about 375 ms for full-screen changes; 150 to 200 ms on
  desktop; over 400 ms may feel slow. Arriving things ease out to rest and
  leaving things ease in. [Material 1: Duration and easing]
- **Make room in about 100 ms.** When a dragged thing pushes neighbors aside,
  NN/g suggests about 100 ms with easing, triggered when the dragged object's
  center crosses the neighbor's edge. [NN/g: Drag and drop]
- **"Juice".** The small effects that make a game feel alive and reactive.
  The reference talk is "Juice it or lose it" by Martin Jonasson and Petri
  Purho (2012); a course summary lists screen shake, camera easing, hit
  animation and knockback among its additions, and practitioner guides
  recommend squash and stretch in limited doses. [Game feel sources (listing)]
- **Disney's principles in interfaces.** One guide applies them to UI: move
  along arcs, exaggerate to show how something works, reward a submit button
  with confetti. A dissenting essay says the twelve principles solve a
  different problem and easing matters most. [Disney principles in UI
  (listing)]
- **Overdoing it.** One essay argues a game can have too much juice: if every
  action shakes the screen and throws particles, the effects become noise
  that hides useful information. Pok Pok's makers avoided anything "loud and
  overstimulating". [Problem Machine: Juice, Crunch, Clarity (listing)]
  [Apple: Pok Pok Playroom]
- **Haptics on the web are patchy.** The Vibration API is listed as
  unsupported in Safari on iOS; a workaround exists but is undocumented. The
  advice is to treat haptics as an extra. [Web haptics sources (listing)]
- **Not found.** Published timings for squash and stretch, overshoot or an
  equip "pop"; any designer statement about a character looking at, smiling
  at or bouncing for an item; blink or idle timing.

## 4. Sound

- **Recorded from real things, calm and repeatable.** Pok Pok's sound designer
  recorded every sound from wooden blocks, kitchen pots and thrift-store
  finds. The aim was sounds that "could be heard a number of times without
  becoming fatiguing" and no "jingles and jangles that get stuck in your
  head", so a parent need not mute the app. [Apple: Pok Pok Playroom]
- **Fixed musical rules.** In Pok Pok's musical toy a color maps to a note
  ("blue is always a C") and a shape to a timbre. [Apple: Pok Pok Playroom]
- **Mix for a tiny mono speaker.** A pre-school game's audio lead mixed for
  the device speaker first: -23 LUFS integrated, true peak -2.3 dB at full
  device volume, with a quieter headphone mix (-28 LUFS). For later
  children's titles he suggested about -16 LU for the speaker. Device
  speakers easily sound too loud and distorted. [Game Developer: Pre-school
  sound]
- **Music is not wall to wall, and taps do not stack.** The same team removed
  music where it competed with other sound, gave a music mute button for
  children who need focus and parents nearby, and stopped repeated taps from
  retriggering voice lines. [Game Developer: Pre-school sound]
- **Sparing, instant, soft.** Samsung: sound only when needed; a soft visual
  style matched with a sine waveform; cancel and delete sound different from
  ordinary input. The page gives no numbers. [Samsung One UI: Sound]
- **Length and speaker limits.** Phone speakers reproduce low frequencies
  poorly and exaggerate some high ones. Informal checklists suggest about 50
  to 100 ms for a tap sound and at most about 200 ms for a confirmation.
  These are rules of thumb, not measurements. [UI sound guides (listing)]
- **Pitch, mood and fatigue.** Consonant tonal sounds read as positive and
  inharmonic ones as negative. Material Design advises limiting how often
  decorative sounds play; game guides give a button several variations; very
  frequent actions suit subtle, almost tactile sounds. [UI sound guides
  (listing)]
- **Creator music: Mii Channel.** Kazumi Totaka composed the Mii Channel
  theme; the plaza piece is described as delicate strings with a lounge feel.
  [Wii channel music (listing)]
- **What is worn can be heard.** In Animal Crossing: New Horizons, footsteps
  are said to reveal whether a character has changed shoes. [Audiokinetic:
  Animal Crossing audio (listing)]
- **Toca Boca and music.** That Toca Boca avoids music in favor of foley was
  not confirmed; a 2015 interview with a co-founder says music is normally
  written for each app. [Toca Boca descriptions (listing)]
- **Not found.** Dress-up games giving each category its own sound; pitched
  "pop" or cloth "swish" conventions; camera shutter sounds; completion
  jingles; advice on pentatonic scales or keys; foley guidance for felt,
  fabric or fur; Tomodachi Life; who wrote the Mii Maker editing music.

## 5. Photo and share features

- **Web Share needs a tap and HTTPS.** `navigator.share()` works only in a
  secure context and only from a user action such as a button press. PNG is
  on MDN's list of shareable file types, but the list is "only a guide": ask
  `navigator.canShare()` first. [MDN: Navigator.share]
- **Canceling is an error.** The promise rejects with `AbortError` when the
  player cancels or no share target exists, and `NotAllowedError` without a
  user action. [MDN: Navigator.share]
- **Check, share, else download.** web.dev's pattern builds a PNG file, asks
  `canShare`, shares if it can, and otherwise downloads the file. MDN marks
  the API "Limited availability"; which browsers lack file sharing was not
  confirmed. [Web Share sources (listing)] [MDN: Navigator.share]
- **Clean frame and shape.** Gacha Club hides its interface on request for a
  clean device screenshot. Picrew's standard picture is a 600 by 600 pixel
  square, with a 9:16 size allowed since 2023. [Gacha Club guides (listing)]
  [Picrew support: basics (listing)]
- **Picrew's permission tiers.** Each maker's creator picks a scope: Personal
  (social media icons, header images, a personal site, printing for oneself),
  Non-Commercial, Commercial, and Processing (edits such as recoloring).
  Whatever the setting, anyone may play, download and share on social media.
  Wikipedia adds that the terms prohibit redistributing generated images; the
  terms page was not read. [Picrew support: Scope of use] [Picrew: other
  pages (listing)]
- **Privacy.** Under COPPA, photos, video and audio containing a child's
  image or voice are personal information. A drawn picture made and saved on
  the device contains neither; that it never reaches a server is a property
  of the design, not a sourced fact. [COPPA sources (listing)]
- **Not found.** A description of the canvas-to-PNG step; conventions for
  backgrounds, stickers, frames and poses in photo modes.

## 6. Accessibility of dress-up and creator interfaces

- **Never color alone (WCAG 1.4.1, A).** Color must not be the only visual way
  to convey information or tell elements apart. Accepted techniques: the same
  information in text, another visual cue, or color combined with a pattern.
  [W3C: Understanding SC 1.4.1]
- **One tab stop per group, roving tabindex inside.** A radio group, tab
  list, list box or grid is one Tab stop; arrow keys move inside it; exactly
  one item has `tabindex="0"`. On re-entry, focus lands on the selected item
  (in a grid, the last focused cell). [W3C APG: Keyboard Interface]
- **Selection may follow focus.** This suits content that is already loaded.
  In the radio group pattern, arrows move and check, wrapping at the ends,
  and the group and each radio need an accessible name. [W3C APG: Keyboard
  Interface] [W3C APG: Radio Group]
- **Focus, selection and unavailable items.** Keep the focus indicator
  distinct from the selected state; `aria-disabled="true"` keeps an
  unavailable option focusable and findable. [W3C APG: Keyboard Interface]
- **Reduced motion (WCAG 2.3.3, AAA).** Motion triggered by interaction can
  be turned off unless essential; it can cause dizziness and nausea for
  people with vestibular disorders. A slide or resize counts; an instant
  change, or a color or opacity change, does not. The `prefers-reduced-motion`
  query is a listed sufficient technique. [W3C: Understanding SC 2.3.3]
- **How phones are held.** An observation of about 1,300 people found 49
  percent using one hand, 36 percent cradling and tapping with the other
  hand, and 15 percent using two thumbs. The thumb's arc is the most
  comfortable and accurate area; for right-handers the bottom and top-right
  corners were least accurate; people look at the center. One later article
  cautions that grips vary. [Thumb zone articles (listing)]
- **Sound as access.** Animal Crossing: New Horizons is described as playable
  by blind players because its audio carries place and state. [Audiokinetic:
  Animal Crossing audio (listing)]
- **Not found.** Any dress-up game or creator that describes a finished look
  to a screen reader; color-blind-safe palettes for swatches; text-size
  guidance for creators.

## 7. Safety and audience

- **When COPPA reaches a general-audience site.** The rule applies when the
  operator actually knows it is collecting personal information from a child
  under 13; asking for an age or birth date creates that knowledge. Children
  using a site does not by itself make it "mixed audience"; the FTC looks at
  the intended audience. [COPPA sources (listing)]
- **What counts as personal information.** Photos, video and audio with a
  child's image or voice, and persistent identifiers that recognize a user
  over time and across sites. [COPPA sources (listing)]
- **Manipulative design is the norm in young children's apps.** A 2022 study
  of 160 apps used by children aged 3 to 5 found it in 80 percent: 65 percent
  pushed longer play, 56 percent purchases, 32 percent ad viewing. Tactics:
  pressure from a character the child feels close to, invented time pressure,
  navigation that blocks leaving, and lures. [Radesky 2022 (listing)]
- **Free apps fare worst.** A 2025 study of 20 free apps recommended for ages
  4 and up found deceptive patterns in every one and heavy advertising in 90
  percent. [arXiv 2512.17819 (listing)]
- **The praised model.** Toca Boca's apps are described as avoiding in-app
  purchases and advertising; parents act as gatekeepers, so content must be
  safe for them and fun for the child. [Motionographer: Toca Boca] [Game
  Developer: Pre-school sound]
- **Not found.** Reviews criticizing named dress-up apps for gacha draws,
  paywalled items or timers; rules outside the United States, not searched.

## 8. What this suggests for a fuzzball dress-up game

Each suggestion names the finding it rests on, and says so where it goes
beyond the sources.

1. **Portrait: fuzzball above, tray below.** Fuzzball in the upper middle,
   where eyes rest; tabs and item tray in the lower half, inside the thumb's
   arc; rare or destructive buttons (reset, sound) in the top corners. Rests
   on the grip figures in section 6.
2. **Wide: the same parts side by side.** Fuzzball on one side, the tray as a
   panel beside it, as in Gacha Club. Reflow one design. Rests on section 1
   (thin evidence: one guide).
3. **Tabs: an icon and a word.** Icon-only tabs were called unclear, and a
   general site serves keyboard and screen-reader players. Rests on section 1.
4. **Every choice is a tile; colors are a swatch row.** No sliders and no
   hidden counts; swatches sit under the chosen item. Rests on the creator
   critiques and Gacha Club's per-item color in section 1.
5. **Scroll the tray natively, and add arrows.** Browser scrolling is exempt
   from 2.5.7; previous and next buttons avoid a swipe-only path (2.5.1).
   Rests on sections 1 and 2.
6. **Tap is the way to wear.** A tap on a tile puts the item on at once; a tap
   on the worn item, or on a "nothing" tile, takes it off; a new item in an
   occupied slot replaces the old one. Rests on 2.5.7 and the child studies.
   The replace rule is a design choice; no source described one.
7. **Dragging is an extra, never the only way.** Allow dragging a tile onto
   the fuzzball because children may expect it: the whole fuzzball is a
   magnetic drop zone, the dragged item is lifted clear of the finger, and a
   missed drop goes back. Rests on NN/g in section 2.
8. **Large tiles.** Never below 44 by 44 CSS pixels, and near 2 cm on a phone
   where the grid allows. Rests on 2.5.8, 2.5.5 and NN/g's child figure.
9. **Autosave every change on the device.** Closing the tab loses nothing.
   Rests on the Gacha Club reviews.
10. **Answer within a frame, settle within 300 ms.** The item appears on the
    frame of the tap; its pop settles in 200 to 300 ms on a phone, 150 to
    200 ms on desktop; nothing over 400 ms; tiles move aside in about 100 ms.
    Rests on section 3. Overshoot has no published figure; tune it by eye.
11. **One reaction per action, and a slightly imperfect idle.** The fuzzball
    squashes and springs back when an item lands and may glance at a touched
    tile; it breathes, blinks and wobbles a little at rest; no screen shake;
    sparkles or confetti only for finishing a look or taking the picture.
    Rests on section 3. The glance is our idea.
12. **Honor reduced motion.** Under `prefers-reduced-motion`, items appear
    instantly or fade, the idle stops and confetti becomes a still flourish.
    Rests on 2.3.3.
13. **Short, soft sounds with variation.** Tap sounds of about 50 to 100 ms,
    confirmations under 200 ms, a few variations each, soft timbres modeled
    on real soft objects, nothing that depends on bass; perhaps one fixed
    consonant note per category. Rests on section 4; the per-category note
    extends Pok Pok's rule and is not a found convention.
14. **Quiet by default; music and haptics optional.** Mix for a small mono
    speaker; any music is a low, calm loop with its own mute; rapid taps do
    not stack sounds; a buzz on equip only where the Vibration API exists.
    Rests on sections 3 and 4.
15. **Share, else download, nothing uploaded.** Make a square PNG on the
    device. The camera button calls `navigator.share` when `canShare` allows,
    from the tap itself; otherwise it downloads; a canceled share shows no
    error. One plain line says what the picture may be used for, modeled on
    Picrew's Personal tier. Rests on section 5.
16. **Words as well as color.** Every swatch has a color name; the chosen tile
    gets a check mark or ring, not just a tint; patterns are shown as
    patterns. Rests on 1.4.1 and the state-clarity critique.
17. **Keyboard groups and a described look.** Each row is one Tab stop;
    arrows move and select at once and wrap; "nothing" is one of the radios;
    the focus ring differs from the selected mark. A text summary such as
    "Wearing: party hat, round glasses" updates on each change. Rests on the
    APG pages; no precedent for the summary was found.
18. **Collect nothing, pressure nobody.** No accounts, no age or name fields,
    no free text shown to others, no uploads, no cross-site identifiers,
    local saves only; no ads in play, no locked items, no timers, no pleading
    character. Rests on section 7.

## Sources

Pages read:

- [W3C: Understanding SC 2.5.7] https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
- [W3C: Understanding SC 2.5.8] https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- [W3C: Understanding SC 2.5.1] https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html
- [W3C: Understanding SC 2.3.3] https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
- [W3C: Understanding SC 1.4.1] https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
- [W3C APG: Keyboard Interface] https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/
- [W3C APG: Radio Group] https://www.w3.org/WAI/ARIA/apg/patterns/radio/
- [Material 1: Duration and easing] https://m1.material.io/motion/duration-easing.html
- [NN/g: Drag and drop] https://www.nngroup.com/articles/drag-drop/
- [Samsung One UI: Sound] https://developer.samsung.com/one-ui/sound-and-haptic/sound.html
- [MDN: Navigator.share] https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
- [Apple: Pok Pok Playroom] https://developer.apple.com/news/?id=5bcex7xf
- [Game Developer: Pre-school sound] https://gamedeveloper.com/audio/re-imagining-the-sound-of-pre-school-games
- [Motionographer: Toca Boca] https://motionographer.com/2016/04/27/the-design-process-behind-toca-bocas-infectious-apps/
- [Picrew support: Scope of use] https://support.picrew.me/en/?p=3017
- [GamesBeat: iPad toys] https://gamesbeat.com/designing-ipad-toys/

Search listings only (pages not opened; where a tag has several addresses, the
listing did not tie each fact to one of them):

- [Sims 4 creator sources (listing)] https://www.gdcvault.com/play/1022085/
  https://ea.com/en-gb/news/the-sims-4-customisation-and-character-interactions
  https://www.patentarcade.com/?p=4758
- [Medium: Mass Effect creator UX (listing)] https://medium.com/@greenmeg/the-user-experience-of-character-creation-mass-effect-12b2cb3b6ccc
- [Roblox DevForum: catalog mockup (listing)] https://devforum.roblox.com/t/need-some-feedback-on-build-mode-catalogue-mockup/2956655
- [Roblox avatar editor reports (listing)] https://about.roblox.com/newsroom/2017/02/avatar-editor-update
  https://devforum.roblox.com/t/avatar-editor-in-mobile-app-and-uwp-app-are-unreasonably-laggy/3263847
  https://devforum.roblox.com/t/the-avatar-editor-is-so-slow-and-unresponsive-in-mobile/3077628
  https://devforum.roblox.com/t/mobile-avatar-editor-fails-to-display-customization-categories/32153
- [Demiplane forum (listing)] https://forums.demiplane.com/t/feedback-on-ui-and-ux/1056
- [Gacha Club guides (listing)] https://gamingonphone.com/guides/gacha-club-list-of-best-outfits-and-how-to-change-them
  https://lunime.fandom.com/es/wiki/Gacha_Club
- [App Store: Gacha Club (listing)] https://apps.apple.com/gb/app/gacha-club/id1527025761
- [ACNH guides (listing)] https://www.gamerevolution.com/guides/643117-animal-crossing-new-horizons-register-outfits-magic-wand-wardrobe
  https://www.gamerguides.com/animal-crossing-new-horizons/guide/walkthrough/day-thirteen/able-sisters-shop-opening
  https://shacknews.com/article/127538/how-to-put-on-your-work-uniform-animal-crossing-new-horizons-happy-home-paradise
- [Picrew support: basics (listing)] https://support.picrew.me/en/?p=1642
- [Picrew: other pages (listing)] https://support.picrew.me/en/?p=3051
  https://en.wikipedia.org/wiki/Picrew
- [Toca Boca descriptions (listing)] https://tocaboca.helpshift.com/hc/en/16-other-toca-boca-apps/faq/28-a-digital-toy-or-a-game---what-is-the-difference
  https://www.businessinsider.in/an-8-year-old-interviews-the-cofounder-of-the-company-who-makes-her-favorite-app/articleshow/47379189.cms
- [Children and touch studies (listing)] https://riunet.upv.es/bitstream/handle/10251/64752/IJHCS-Nacher.pdf
  https://www.yorku.ca/mack/interact2019.html
  https://research.tue.nl/en/publications/children-may-expect-drag-and-drop-instead-of-point-and-click/
- [NN/g: Children's physical development (listing)] https://www.nngroup.com/articles/children-ux-physical-development/
- [Game feel sources (listing)] https://en.wikipedia.org/wiki/Game_feel
  https://medienwissenschaft.uni-bayreuth.de/wp-content/uploads/GxD-10-Game-Feel.pdf
  https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects
- [Problem Machine: Juice, Crunch, Clarity (listing)] https://www.patreon.com/ProblemMachine/posts/juice-crunch-and-81485657
- [Disney principles in UI (listing)] https://ixdf.org/literature/article/ui-animation-how-to-apply-disney-s-12-principles-of-animation-to-ui-design
  https://medium.com/ux-in-motion/ui-animation-principles-disney-is-dead-8bf6c66207f9
- [UI sound guides (listing)] https://medium.com/@Littlejohn/3c3b30e98177
  https://www.toptal.com/designers/ux/ux-sounds-guide
  https://creatorsoundspro.com/why-players-click-faster-the-psychology-behind-ui-sound-feedback-in-games
  https://m2.material.io/design/sound/applying-sound-to-ui.html
- [Wii channel music (listing)] https://www.vice.com/en/article/replaying-the-pretty-synthwave-tunes-of-the-wii-channels
  https://en.wikipedia.org/wiki/Kazumi_Totaka
- [Audiokinetic: Animal Crossing audio (listing)] https://www.audiokinetic.com/en/blog/animal-crossing-is-playable-by-the-totally-blind
- [Web Share sources (listing)] https://web.dev/articles/files/share-files
- [Web haptics sources (listing)] https://caniuse.com/mdn-api_navigator_vibrate
  https://www.mintlify.com/lochie/web-haptics/advanced/browser-support
- [Thumb zone articles (listing)] https://smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users
  https://medium.com/@mibosc/mobile-ui-ergonomics-how-hard-is-it-really-to-tap-different-areas-of-your-phone-interface-bb043d409af8
- [COPPA sources (listing)] https://ftc.gov/tips-advice/business-center/guidance/complying-coppa-frequently-asked-questions
  https://fpf.org/blog/ftc-updates-coppa-faqs/
- [Radesky 2022 (listing)] https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/
- [arXiv 2512.17819 (listing)] https://arxiv.org/html/2512.17819
