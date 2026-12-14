# Tideledger Cove — design notes

**One line:** a day of dock fishing where the ledger matters as much as the
line — cast well, read the thrash, count every fish, and know exactly what
the day was worth before dusk.

## The loop

1. **Pick a water** (Sunny Shallows / Reedbed Shade / Deep Channel). Each
   spot has a glowing cast band, its own species table, and hours when it
   shines; the panel shows the locals before you commit.
2. **Charge and cast.** Hold to fill the power meter (it ping-pongs, so
   timing is the skill), release to send the bobber arcing out. Cast
   quality feeds bite speed, fish size and rarity.
3. **Wait and watch.** Nibbles dip the bobber; the real bite plunges it
   with a shrinking strike window. Striking early scares the fish;
   striking late loses it.
4. **Reel against the thrash.** Hold to gain line and tension; the fish
   cycles between steady pulls and thrashes (telegraphed on screen).
   Holding through a thrash spikes tension toward the snap limit; easing
   off bleeds tension but too much slack shakes the hook free. Big fish
   leap clear of the water near the dock.
5. **Count and price.** The catch card names the fish, its weight and
   value; it joins the creel, the catch count, the log and the species
   dex. The ledger always shows sold + creel = what the day is worth.
6. **Sell and upgrade.** The harbour shop buys the creel at today's
   market prices and sells rod/line/bait tiers that visibly change the
   cast band, snap limit, bite rate and rarity table.
7. **Order and streak.** The harbour posts a daily order (a named
   species, a count, bonus coins on delivery) shown in the ledger
   panel. Consecutive catches build a streak: from the third fish,
   each catch earns +10% value per streak step (capped +50%); a snap
   or shake-free breaks it. Trophy-size fish (top of the weight range)
   and perfect casts are tallied for the day summary.
8. **Dusk ends the day** at 20:00 with a ledger summary; tomorrow brings
   new weather (sun/cloud/rain/wind, each with bite and rarity effects)
   and new per-species prices.

## Content

- 12 original species (Copper Minnow … Gilt Kingfish, Widow's Ghost),
  each with rarity, weight range, price per kg, fight strength, favourite
  spots and hours, colours, pattern and a one-line blurb.
- Daylight from 06:00 to 20:00 drives the sky, sun path, water colour,
  lantern and lighthouse; species availability follows the clock, so dawn
  and dusk fish are a real planning choice.
- Ambient life: cruising fish, bubbles, birds, drifting clouds, rain
  streaks, reedbed, lily pads, sun glitter, underwater weed and rocks.
- Synthesized WebAudio: cast whoosh, splashes, nibble/bite cues, reel
  ticks, line strain, snap, catch jingle, coins, harbour bell.

## Controls

Mouse hold/release (or Space) for cast, strike and reel; click tabs,
spots and shop buttons; keys `1`/`2`/`3` spots, `L` log, `B` shop,
`S` spots, `M` mute. `?seed=` replays a fixed day; `?shot=cover|reel|
log|shop` poses the screenshot scenes through real game state.
