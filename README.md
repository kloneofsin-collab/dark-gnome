# Dark Gnome: Conquest of the Hollow

A Phaser 3 dark-fantasy action platformer, played in landscape. 24 levels in six worlds, a mini-boss on every fourth level, and the Gnome King on the last.

Play: https://kloneofsin-collab.github.io/dark-gnome/

| World | Levels | Boss |
| --- | --- | --- |
| Dark Forest | 1-4 | Sir Brambleiron |
| Dark Caves | 5-8 | Gloomfang |
| Dark Swamps | 9-12 | Bogmother Muckroot |
| Deadly Fairy Forest | 13-16 | Queen Nightbloom |
| Gnome Tree Houses | 17-20 | Captain Oakshield |
| Great Tree Castle | 21-24 | The Gnome King |

    npm install
    npm run dev                    # play locally
    npm run build                  # type-check and build to dist/
    node tools/single-file.cjs     # one-file version in release/
    node qa/verify.cjs             # real-input browser checks and screenshots
    npm run preview -- --port 4179 # then: node qa/playthrough.cjs (a bot plays all 24 levels)
                                   #   or: node qa/platforms.cjs (jumps onto every platform)

Levels are in src/levels.ts, enemies and bosses in src/data.ts, and all scenery is drawn in code in src/art/.

Keyboard: A/D or arrows move, W/Space/Up jump (twice in the air), J/Z fire, K/X wand, 1-4 orbs, U upgrades, P pause, M mute.
Touch: pads appear automatically. Held upright, the game pauses and offers to turn itself sideways.
