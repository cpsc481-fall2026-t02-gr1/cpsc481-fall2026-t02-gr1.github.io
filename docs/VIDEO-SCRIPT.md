# Video script (draft): What Goes Where

Final prototype video, **5–8 minutes**. The brief asks for: a brief overview and context, the design considerations, a walkthrough of the full system, and a reflection based on the heuristic evaluation. **Every member must take part**, so there is one part per member below (about 1 minute each, ~7 minutes in total).

The TA uses this video as a guide to the live demo, so the walkthrough parts follow the same order as `MARKER-INSTRUCTIONS.md`.

**How to record:**
- Screen-record the live site on a phone (iPhone: Control Centre → Screen Recording; Android: Quick Settings → Screen record), or on a computer in Chrome's phone view (F12, then Ctrl+Shift+M).
- Use a **private window**, so you don't get an old saved copy and Saved starts empty. Check in the repo's Actions tab that the last push has a green tick, so everybody films the same version.
- **To show where your finger touches**, open the app with `?touches=1` at the end of the address: https://cpsc481-fall2026-t02-gr1.github.io/?touches=1 . A grey circle with a white ring follows your finger (and fades when you lift it). It works on iPhone and Android and shows in the screen recording. It stays on while you move between screens. Open the plain address (without `?touches=1`) and it is off.
- Each member records their voice over their part. Showing your face in a small corner is optional.
- Upload to YuJa (https://ucalgary.yuja.com/) or to D2L if under 2 GB, and put the link in the portfolio.

**The one-time message.** The first time an item is saved automatically, a message appears at the bottom for about 9 seconds: "We save the items you open so you can sort them. You can turn this off in Saved." with a **Turn off** button. It shows once per browser. Whoever films first sees it (Part 3, when the pizza box is saved): say one sentence about it, or open an item once before filming so it is already gone. Do not tap **Turn off** on camera, or auto-save stops for the rest of that session.

---

## Part 1: Overview and context (≈ 0:45) · *(member name)*
**Show:** title card with the project name, group T02-1 and all names (Oluchukwu Ani, Bianca Asuncion, Ferran Villarta, Ali Awan, Bobby Brar, Xavier Lachance), then the Home screen.

**Say (draft):** "This is What Goes Where, our redesign of the City of Calgary's waste sorting guide. People in Calgary often don't know which cart something goes in: blue, green or black, or a drop-off. In Part I we found that the current City tool is slow and hard to scan on a phone, needs a lot of scrolling in the A–Z list, and spreads the answers over many pages *(check this wording against the Part I section "Why a new system is needed")*. Our goal was a phone app that gives the answer in a few seconds and helps people actually sort their items."

## Part 2: Design considerations (≈ 1:15) · *(Bianca)*
**Show:** an item answer (Rinsed glass jar), the pizza box choice, and the Saved panel.

**Say (draft), main decisions and why:**
- The answer comes first, big and in the bin's colour, so it's clear at a glance.
- "It depends" items ask one simple question instead of a long text.
- Hazardous items show the warning before anything else.
- Every item you open is saved automatically, so Saved becomes your list of things to sort, with ticks for what's done. The first time, a short message explains it and offers to turn it off.
- Plain language and the City's own answers, with a link to the source (the arrow ↗ shows that it opens a new tab).
- Accessibility: contrast checked (an automatic test keeps every text colour above the minimum), large tap areas (A–Z letters, remove button). The buttons have labels for screen readers, but we have not tested with a screen reader yet (do not say "works with screen readers").

## Part 3: Walkthrough: finding an answer (≈ 1:30) · *(member name)*
**Do (instructions A–F):**
1. Type "piz", pick **Pizza box**, choose **Greasy** → GREEN BIN; switch to **Clean** → BLUE BIN. The one-time auto-save message appears here (see above).
2. Shortcut: type "rinsed glass jar" + search → straight to the answer.
3. Typo "cardbord" → **Did you mean cardboard?**
4. "bike tube" → no-result screen with four ways out; **Report missing item** → type an email (for example name@example.com) and **Submit**. The screen says "You will get an email at … with the answer. We will deal with your report soon", with a small "Demo only: nothing was really sent" note.
5. "battery" → warning first → **Find a drop-off near me** → map → tap a pin. The markers are not blue or green, so they cannot be mistaken for the bins.
6. Optional (15 seconds): search "pop can": **BLUE BIN!** "No deposit refund." **or** **BOTTLE DEPOT** "Get your deposit back." Then type "recycling": it opens the blue bin page.

**Say:** what each step shows (search help, error recovery, safety first). Step 6 shows that two answers are separated by "or", with a line in each.

## Part 4: Walkthrough: Saved and sorting (≈ 1:00) · *(Ferran)*
**Before filming:** have 5 items saved (tap each one in a list, do not reload), none ticked, on the same day you record (so they are under TODAY).

**Do (instructions G):** open Saved, tick the box on the **left** of each item (under SORTED) until **All sorted ✓**, remove one with ⊗ (on the right) and **Undo** it, **Remove sorted items**, open **How saving works**, show the auto-save switch.

**Say:** how Saved lowers memory load (you don't have to remember what you looked up), and that every action can be undone. The remove button is far from the tick on purpose, so you don't remove an item when you meant to tick it.

## Part 5: Walkthrough: browsing and the other features (≈ 1:30) · *(member name)*
**Do (instructions H–J):**
1. Categories: **Food Packaging → Metal → Tin can**; A–Z: tap **P**, type "bat" in **Search this list…**, scroll down and tap **Back to top**.
2. Crash course: **Blue** bin.
3. Photo search: camera → capture → pop can result; **BROWSE DEVICE** → not recognised → report with photo.
4. Calendar: "Example schedule" at the top and the **next collection**. Point at today (dark circle) and the weekday names; tap a date with a letter (B blue, G green, K black) to see its bin; use the arrows for another month. Typing an address only changes the title (demo). Then **Building** guide for "123 Example St NW".
5. **Help**: the tips are in a closed block, **Commonly asked questions**, so the contact form is visible at once. Type "drop" in the help search: the block opens. Fill the form (an issue and an email) and **Submit**: **Message sent**. **Language**: English for now.
6. Open the ☰ menu, then press the phone's **Back** button: the menu closes and you stay on the page (the same for every pop-up).

**Say:** these show the breadth of the design. Mention that the map, calendar, building, photo recognition and the report and Help forms (nothing is sent) use demo data.

## Part 6: Reflection from the heuristic evaluation (≈ 1:00) · *(member name)*
**Show:** a slide or the screens involved (the evaluation table in the portfolio is a good slide).

**Say (facts to use; each member puts them in their own words):**
- What we did: we evaluated our own live app on phones with Nielsen's 10 heuristics, and merged the lists. We found **18 problems: 2 major, 9 minor and 7 cosmetic; none catastrophic.** No problems were found for "recognition rather than recall" and "help and documentation".
- The two major ones: the phone's Back button left the screen instead of closing a pop-up, and common searches such as "plastic bottle" ended in a dead end.
- What we changed because of them: Back now closes pop-ups; the search has more items, a fallback for two words, and bin words ("recycling"); a removed item no longer comes back when you press Back; the calendar shows the next collection and today; Submit is the main button in the forms; the map markers have their own colours; an "or" between the two drink-container answers. **15 problems are fixed and 2 partly; none is left unfixed.**
- What still needs work: the guide has only 44 items, not the whole City guide; auto-save stays on by default (a message now explains it); the calendar, map, building guide and photo search use made-up data; we have not tested with a screen reader, on both iPhone and Android, or with people outside the team.
- Closing: thanks, and the live link on screen.

---

**Checklist before uploading:** 5–8 minutes (the parts add up to about 7:00; the optional step in Part 3 and the new steps in Part 5 add some seconds, so trim there if it goes over 8:00) ✓ · every member speaks ✓ · all major features shown ✓ · shortcuts shown (Part 3, step 2; Part 5 A–Z letters; bin words in Part 3 step 6) ✓ · audio clear ✓ · link works in a private window ✓ · everybody filmed the same live version (green tick in Actions) ✓




### Shot list (about 1:00)

|Time|Do|Say (in your own words)|
|---|---|---|
|0:00–0:10|Tap the **bookmark** at the top. Saved opens: TODAY group, items with their bin tags. Point at "Greasy or has food on it" under the pizza box.|The list builds itself as you look things up, and it remembers the option you chose. You don't have to remember what you looked up.|
|0:10–0:25|Tick the box on the **left** of each row, one by one. Show that the tick turns green and the name goes grey.|The tick means "this item is in its bin".|
|0:25–0:30|When every item is ticked, the green **All sorted ✓** banner appears. Stop on it for a second.|When everything is ticked, the task is finished.|
|0:30–0:40|Tap **⊗** on one item. The message appears. Tap **Undo**. The item comes back.|Every removal can be undone for a few seconds.|
|0:40–0:48|Tap **Remove sorted items**. The ticked rows disappear. Tap **Undo** again.|The same for removing many at once.|
|0:48–0:56|Tap **How saving works**, scroll it briefly, then tap **Got it**. Point at the **AUTO-SAVE SEARCH** switch.|Auto-save is on by default, and people can turn it off. Then each item shows "+ Save" instead.|
|0:56–1:00|Close with ✕.|Closing line, for example: sorting a whole list takes no memory, and nothing is permanent.|

