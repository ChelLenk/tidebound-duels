# tidebound-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ChelLenk/tidebound-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ChelLenk/tidebound-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Tidebound Duels** — a lane card battler of chains, tides and readable
intent. Play creatures into three lanes (West Reef, Deep Channel, East
Shoal) against a ladder of three duellists: Pip the Reef Runner, Captain
Sable, and the Drowned Queen. Your foe's hand is **face up** — their plan
is on the table, and beating them means reading it and countering it.

Every card belongs to one of four suits — **Ember, Tide, Thorn, Gale** —
each with its own glyph, colour and sixteen creatures (64 cards in all, costs 1-7,
from 1-cost squires and pages to 7-cost leviathans, titans and sovereigns).
Playing same-suit cards back to back in one turn builds a **Chain**: each
link after the first grants that card +1 power for good, so sequencing a
hand is a puzzle in itself. Each lane also favours one suit (the **lane
tide**, rotating every round) for +1 combat power. Thirteen abilities combine
across suits: Surge, Strike, Draw, Mend, Shield, Freeze, Rally, Pierce,
Venom, Siphon (drain the foe in lane, restore life), Aegis (ward
your other creatures with Shields), Echo (add a copy of the card to your
hand) and Overflow (gain energy this round). Win a duel and you **draft
1 of 3 relics** from a 12-relic catalogue (Ember Heart, Tide Ledger,
Chain Anchor, Pearl Aegis, Storm Compass, Venom Vial, Siphon Chalice,
Gale Feather, Thorn Crown, Deep Pearl, Phoenix Ash, Kraken Eye) — each a
real, persistent engine rule that carries up the ladder and shows in the
relics panel. A live **forecast panel** tells you exactly what a play does —
chain bonus, tide bonus, who dies, what pierces through — before you
commit. End your turn and the foe plays from their visible hand (hunting
lethal, taking winning trades, building their own chains), then every
lane clashes at once: unblocked creatures strike the hero, blocked ones
trade. Energy grows each round, decks fatigue, hero powers (your Tidecall,
Sable's Iron Aegis, the Queen's Cold Grasp) swing close rounds, and the
first hero to 0 life falls.

All art is drawn in code (card frames, suit glyphs, creature silhouettes,
portraits), all sound is synthesised WebAudio, and the game runs fully
offline from static files — no network, no assets.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in / dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

Controls: click a card then a glowing lane, or **1–7** pick a card ·
**←/→** choose lane · **Enter** play · **E** end turn · **H** Tidecall ·
**1–3** draft a relic between duels · **M** mute · **R** restart duel.
Add `?seed=N` to replay a match;
`?shot=title|table|draft|win|loss` renders the screenshot scenes.

Source layout: `game/src/cards.js` (suits, the 64-card catalogue, the
12 relics, decks, the ladder), `engine.js` (match state, chain, combat,
relic effects, forecast — pure
logic, also runs headless for balance sims), `ai.js` (the opponent's
readable planner), `art.js` (glyphs, silhouettes, portraits, card frame),
`render.js` (title, table, victory and defeat screens), `audio.js`
(synthesised sound), `rng.js` (seeded randomness), `main.js` (input, turn
flow, animation, screenshot scenes).

---

<sub>Entered on [make.fun](https://make.fun/?ref=vy39te9w&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
