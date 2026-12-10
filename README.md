# Backyard Disc Golf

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
1. Go to https://console.firebase.google.com and **Add project** (Google Analytics can be off).
2. **Build → Firestore Database → Create database**, production mode, a US location.
3. In Firestore, open the **Rules** tab, replace everything with the contents of `firestore.rules`, and **Publish**.
4. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save**.
5. **Authentication → Settings → Authorized domains → Add domain**: `<your-username>.github.io`.
6. **Project settings (gear) → General → Your apps → Web (</>)**, register the app, and copy the `firebaseConfig` values.
7. Paste them into `config.js` in place of `firebase: null`, and commit.
8. Open the app, and on the Course tab tap **Set up the course**. Every phone then shares the same course, players, rounds and comments. Rounds played with no signal sync later.

Already set up Firebase with an older version? Paste the new `firestore.rules` in again and Publish. It adds the `comments` and `photos` collections used by the Clubhouse and tee photos; without them, posts and photos stay on the phone that added them.

Photos are shrunk on the phone (about 200 to 600 KB each) and stored in Firestore itself, so they work on Firebase's free Spark plan. Firebase's separate photo storage (Cloud Storage) now needs the paid Blaze plan, which is why it isn't used. The free plan holds 1 GB, roughly 2,000 to 4,000 photos.

Anyone who has the app's link can use it and edit the course. The course ID in `config.js` is what links phones to the same course.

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

## Getting around the map
The Course tab map can be dragged, pinched and twisted with two fingers. The square button recentres it. Double-tap does the same.

## Editing the course
- Tap anything on the Edit map (a tee pad, basket, tree, bed or corner) and a bar appears over the map with **Tee here**, **Basket here**, **Move here** or **Add corner here**. Stand on the spot and tap it.
- **Add** (bottom left of the Edit map) adds a tee and hole, basket, tree, shrub, stump, bushes, ground surfaces, fences, hedges, walls, paths or buildings. Pick **Where I'm standing** to place it with your phone's GPS (it averages a few seconds of readings), or **Walk around it** for outlines: stand on each corner and tap Add corner.
- Every hole, basket and shape has a **where I'm standing** button, so anything can be re-placed later by walking to it.
- **Shot lines** can bend: open a hole, tap the + on its line, and drag the dot around the tree. Distances follow the bend.
- **Shared tees:** open a hole and tap the number of the hole that throws from the same pad. The pad then shows both numbers (for example 6·8) and moves for both holes.
- **Par:** every hole starts at par 2. Change one hole on its page, or all of them at once in Edit > Settings.
