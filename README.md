# Frostline

[Play Frostline](https://frostline-rush.curlystarfish128.chatgpt.site) · First-person downhill racing in the browser.

Race through gates in Sprint or Descent, or explore in Freeride. Each ranked course keeps a best time per public nickname. Nicknames are shared and unauthenticated.

Use A and D to carve, W to tuck, S to brake, Space to jump, R to retry and P to pause.

## Run locally

Use Node.js 22.13+ and npm.

```sh
npm ci
npm run build:game
npm run build
npx wrangler d1 migrations apply DB --local --config dist/server/wrangler.json --persist-to .wrangler/state
npm start
```

Open the local URL printed by Wrangler. Local scores use a separate Cloudflare D1 database.

Edit the Three.js client in `game/` and rerun `npm run build:game` to regenerate the browser bundle, page and simulation modules. The worker in `worker/` serves the game and checks race results before storing times. See [licenses](public/licenses.txt) for third-party notices.
