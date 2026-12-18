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
each with its own glyph, colour and ten creatures (40 cards in all, costs 1-6).
Playing same-suit cards back to back in one turn builds a **Chain**: each
link after the first grants that card +1 power for good, so sequencing a
hand is a puzzle in itself. Each lane also favours one suit (the **lane
tide**, rotating every round) for +1 combat power. Eleven abilities combine
across suits: Surge, Strike, Draw, Mend, Shield, Freeze, Rally, Pierce,
Venom, Siphon (drain the foe in lane, restore life) and Aegis (ward
your other creatures with Shields). A live **forecast panel** tells you exactly what a play does —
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
**M** mute · **R** restart duel. Add `?seed=N` to replay a match;
`?shot=title|table|win|loss` renders the screenshot scenes.

Source layout: `game/src/cards.js` (suits, the 40-card catalogue, decks,
the ladder), `engine.js` (match state, chain, combat, forecast — pure
logic, also runs headless for balance sims), `ai.js` (the opponent's
readable planner), `art.js` (glyphs, silhouettes, portraits, card frame),
`render.js` (title, table, victory and defeat screens), `audio.js`
(synthesised sound), `rng.js` (seeded randomness), `main.js` (input, turn
flow, animation, screenshot scenes).

---

<sub>Entered on [make.fun](https://make.fun/?ref=vy39te9w&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
