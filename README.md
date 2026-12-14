# Tideledger Cove

An original fishing game for the make.fun best-fishing-game bounty. One day
on the dock at Gullwater: pick a water, charge a cast into its glowing
band, strike when the bobber plunges, and reel against the fish's thrash
without snapping the line. Every catch is counted in the creel, the ledger
prices what the day is worth, and the harbour shop sells better tackle for
tomorrow.

- **Three waters, three tempers:** Sunny Shallows (fast, kind), Reedbed
  Shade (ambush fish at dawn and dusk), Deep Channel (heavy fish, hard
  fights). Landing the cast in the spot's band improves size and rarity.
- **Read the fight:** hold to reel, ease off while the fish thrashes.
  Tension past the line's limit snaps it; too much slack shakes the hook.
- **A counted day:** 12 invented species with favourite waters and hours,
  daily weather and market prices, a catch log, a species dex, and a
  ledger that totals sold fish plus creel value — what the day is worth.
- **Harbour order & hot streak:** each day the harbour orders a named
  species for bonus coins, and consecutive catches build a streak that
  fattens every price (+10% per catch past the second) until a fish
  snaps or shakes free. Trophy-size fish and perfect casts are counted
  in the day's ledger too.
- **Tackle shop:** three tiers each of rod (wider band, calmer line), line
  (higher snap limit) and bait (faster bites, rarer fish).
- **Controls:** mouse hold/release or Space to cast, strike and reel;
  `1`/`2`/`3` change spot, `L` log, `B` shop, `S` spots, `M` mute.
  Add `?seed=anything` to replay the same weather, prices and fish.

All art is canvas paths and all sound is WebAudio synthesis — static
files, zero network requests, no external assets.

Play locally: `node serve.ts` then open http://localhost:8080
Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

Source layout: `game/src/species.js` (fish, spots, weather, tackle),
`game/src/scene.js` (cove painter: sky, dock, angler, fish), 
`game/src/panels.js` (HUD, log/ledger, shop, overlays),
`game/src/main.js` (day state machine, fishing simulation, input,
screenshot staging), `game/src/audio.js` (WebAudio synth),
`game/src/rng.js` (seeded random).

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/q295273425/tideledger-cove/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/q295273425/tideledger-cove/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Built for the [make.fun fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
