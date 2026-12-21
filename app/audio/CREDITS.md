# Sound samples

Every file here is public domain (CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/). Each was trimmed,
mixed to mono, levelled and encoded to mp3 with ffmpeg. `app/audio.js` plays a sample when it is listed in its
`MANIFEST` and has loaded; until then, and whenever a file is missing or cannot be decoded, the synthesised sound
of the same name plays instead.

| File | Used for | Source file | Pack | Author | Licence |
| --- | --- | --- | --- | --- | --- |
| coin.mp3 | one coin earned | inventory/coin.wav | RPG Sound Pack (opengameart.org/content/rpg-sound-pack) | artisticdude | CC0 |
| coins.mp3 | a purse of coins | OGG/handleCoins.ogg | 50 RPG sound effects (opengameart.org/content/50-rpg-sound-effects) | Kenney (kenney.nl) | CC0 |
| rustle.mp3 | parchment, page turn | OGG/bookFlip2.ogg | 50 RPG sound effects | Kenney | CC0 |
| seal.mp3 | a seal pressed, an item equipped | OGG/metalLatch.ogg | 50 RPG sound effects | Kenney | CC0 |
| gate.mp3 | a gate opening | OGG/doorOpen_2.ogg | 50 RPG sound effects | Kenney | CC0 |
| pila.mp3 | javelins thrown | battle/swing.wav | RPG Sound Pack | artisticdude | CC0 |
| knock.mp3 | wooden knock | inventory/wood-small.wav | RPG Sound Pack | artisticdude | CC0 |
| tick.mp3 | small interface click | OGG/metalClick.ogg | 50 RPG sound effects | Kenney | CC0 |

To add or replace a sample: drop the file here, list it in `MANIFEST` in `app/audio.js` (key = the sound's name in
`SFX`), add it to `CORE` in `sw.js`, and add a row above with its source and licence. Only CC0 or own recordings.
