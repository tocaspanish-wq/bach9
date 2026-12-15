# The Bach9

A phone app (installable web app) for a private backyard disc golf course: live GPS and compass on hole maps, scorecards with cardmates, player profiles with best rounds and ratings, a clubhouse board with comments, and a course editor.

## Files
- `index.html`, `app.css`, `js/` – the app
- `config.js` – the only file you edit: course ID and Firebase settings
- `data/` – terrain from the USGS 1 m lidar survey and the starting course
- `sw.js`, `manifest.webmanifest`, `icons/` – offline support and home-screen install
- `firestore.rules` – security rules to paste into Firebase

## Hosting on GitHub Pages
1. Put all of these files at the top level of a GitHub repository.
2. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main, folder: / (root) → Save**.
3. After a minute the app is live at `https://<your-username>.github.io/<repo-name>/`.

## Turning on sync across phones (Firebase, free)
1. Go to https://console.firebase.google.com, sign in with a Google account, and **Create a project**. Google Analytics can be off.
2. Left menu, **Databases & Storage → Firestore → Create database** (or type Firestore in **Search for products**). If asked for an edition, pick **Standard**. Location: a United States one (for example nam5). Start in **production mode**.
3. In Firestore, open the **Rules** tab, replace everything with the contents of `firestore.rules`, and **Publish**.
4. Left menu, **Security → Authentication → Get started**. On **Sign-in method**, pick **Anonymous**, switch it on, **Save**.
5. Still in Authentication, **Settings → Authorized domains → Add domain**: `<your-username>.github.io` (no https, no folder).
6. **Project Overview → + Add app →** the web icon `</>`. Give it a nickname, leave Hosting unticked, **Register app**, and copy the `firebaseConfig` block.
7. In GitHub, open `config.js`, click the pencil, replace `null` after `firebase:` with what you copied (from `{` to `}`), and **Commit changes**.
8. Wait a minute, open the app link, and tap **Setting up a brand-new course? Start one here**, then **Set up the course**.
9. **Edit → Settings → Share the invite** and send the link to your group.

## Who can see it
- With Firebase on, the course only opens from the invite link (`…/?c=CODE`). The bare app link shows a "Private course" screen. The code is never in the public files, so the GitHub repo leads nowhere.
- Anyone with the invite link can see scores, comments and photos, post, and edit the course. Anyone in the app can share the invite again from Edit → Settings, the Clubhouse or Players.
- Live GPS stays on each phone. Nothing tracks where people are.
- The app asks search engines not to list it.
- Someone who finds the bare link could start their own empty course on the lock screen, but can't see yours.

## Installing on a phone
- **iPhone (Safari):** open the link, tap Share, then **Add to Home Screen**.
- **Android (Chrome):** open the link and tap **Install app** (or use the menu → Install app).
Allow location when asked; on iPhone also allow motion and orientation so the compass works.

## Map styles
- **Illustrated (default):** a drawn map of the yard. Surfaces, buildings, trees, fences and paths come from the shapes in Edit > Map, so changing a shape there changes the drawing. Fine contour lines from the USGS 3DEP lidar survey (2014) show the slope: a light line every foot of height and a slightly stronger one every 5 ft. Lines close together mean steep ground. The layers button turns them off and switches to winter trees (bare branches).
- **Leaf-off aerial:** Virginia Base Mapping Program's most recent statewide photo (VGIN). Taken with the leaves off, so you can see under the trees.
- **Satellite:** Esri World Imagery.
If one fails to load the app switches to the next one. Pick another any time with the layers button.

## Layouts (summer, winter and so on)
A layout is one set of tees, baskets and pars with its own leaderboard. The drawn map is shared.
- **Make one:** Edit > Holes, tap **+** next to the layout name. It starts as a copy; move tees, baskets or pars, then Save.
- **Current layout:** **Make it current for everyone** switches every phone to it (for example when winter starts). Anyone can still flip between layouts on the Course tab, the Clubhouse or when starting a round.
- **Small tweaks stay together:** nudging a basket or tee keeps the same leaderboard and stats.
- **Big changes:** if a save adds or removes holes, or changes a layout's length by more than a fifth, the app asks whether to keep scores together or start a fresh leaderboard. **Fresh leaderboard** is also a button on the layout. Old rounds always stay in everyone's history.

## Plays like
Each hole and the GPS distance to the basket show a "plays like" distance, using the PDGA effective-length rule: add 3 ft for every foot the basket sits above you, take off 3 ft for every foot it sits below. On very short, steep drops it never goes below a third of the real distance. Heights come from the lidar survey, so they are the ground under the tee and the basket.

## Photos
- **Tee photos:** in Edit, open a hole and tap **Add a photo from the tee**. Take it standing on the pad, facing the basket. Players see it on the hole page and during a round, and can tap it to see it full screen.
- **Posts and rounds:** the camera button in any comment box (the Clubhouse board, or the comments on a finished round) adds up to 4 photos per post.
- **The wedding photo:** sits at the bottom of the Course page, and pops up on the Round complete screen for an ace, a new personal best, or the first round finished on a phone. To swap it, replace `img/wedding.jpg` and `img/wedding-360.jpg` (both square).

## Fixing a round
Open any finished round (from Home or the Clubhouse) and tap **Edit scores** next to the Scorecard heading. Tap a score to change it, then **Done editing**. Changes save for everyone, ratings and bests update, and the round shows "edited".

## Starting clean
Edit > Settings > **Start clean**:
- **Clear test data** deletes every round, score, Clubhouse post and comment (and their photos), with an option to remove all player names too. The map, holes, layouts, tee photos and invite link stay. Download a backup first if you might want any of it.
- **Reset this phone** forgets who's using that phone and brings back the tips and the home screen prompt. Nothing shared changes.

## Playing a round
- **Start a round** on the Course page, tap who's playing (in throwing order), then **Tee off**.
- Each player's score starts at –. The first **+** sets par and the first **−** sets one under, then they count up and down. Tap the score to pick any number.
- A crown marks whoever is leading. An ace gets confetti.
- The screen stays on during a round, so the phone doesn't lock between holes.
- **Course** (top left) leaves the round saved. **Menu** (top right) has the scorecard, hide/show the hole map, add a player, help, finish, and delete.
- After the round, **Share the scorecard** makes a picture of the results to send by text or post.

## Rounds in progress
- **Resume round** only shows on phones that are on the card (or started the round).
- Everyone else sees a **Live now** card with **Follow** (watch the scores come in) and **Join the card** (adds them and opens the round at the group's hole).
- Several phones can keep score on the same card. Each tap only saves that player's scores, so phones don't overwrite each other.
- A round nobody has touched for 12 hours shows as **Unfinished round** for the people on it, with **Resume**, **Finish it** and **Discard**.

## Comments
The keyboard's Send key posts, as does the send arrow. If you leave a round's page with **Done** (or the X) while a comment is typed, it gets posted rather than lost. Half-written posts are kept if you switch tabs.

## Help
The **Help** button on the Course page (and **Help** in the round menu) covers scoring, getting around, fixing a round and the map. New phones also see a short quick-start card on the Course page until their first round is finished.

## Getting around the map
Drag, pinch or twist the map with two fingers. **Find me** shows where you're standing. **Recenter** appears once you've moved the map and puts it back. **Full map** opens the whole course, where **Map style** changes how it looks.

## Updates
When you upload a new version to GitHub, phones switch to it by themselves: straight away if the app is sitting on a quiet page, otherwise the next time it's closed and reopened.

## Editing the course
- Tap anything on the Edit map (a tee pad, basket, tree, bed or corner) and a bar appears over the map with **Tee here**, **Basket here**, **Move here** or **Add corner here**. Stand on the spot and tap it.
- **Add** (bottom left of the Edit map) adds a tee and hole, basket, tree, shrub, stump, bushes, ground surfaces, fences, hedges, walls, paths or buildings. Pick **Where I'm standing** to place it with your phone's GPS (it averages a few seconds of readings), or **Walk around it** for outlines: stand on each corner and tap Add corner.
- Every hole, basket and shape has a **where I'm standing** button, so anything can be re-placed later by walking to it.
- **Shot lines** can bend: open a hole, tap the + on its line, and drag the dot around the tree. Distances follow the bend.
- **Shared tees:** open a hole and tap the number of the hole that throws from the same pad. The pad then shows both numbers (for example 6·8) and moves for both holes.
- **Par:** every hole starts at par 2. Change one hole on its page, or all of them at once in Edit > Settings.
