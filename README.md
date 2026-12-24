# Black Thaw

A third-person open-world action and stealth game that runs in the browser. You are Elias 4417, a Bheem soldier under cover in Varnholm, a frozen port held by J.A.Y. Forces in 2022: drive, sneak, talk, fight and choose who pays.

For adults: strong violence.

**Play:** https://n4dnkg8jjs-create.github.io/black-thaw/

Best in a recent desktop Chrome, Edge, Firefox or Safari. The whole game is about 130 MB and loads in parts. If it runs slowly, lower the quality in Settings.

## Run it on your own computer

The game needs a small web server, because browsers block modules opened straight from a folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is in here

| Folder | Holds |
|---|---|
| `js` | the game code, plain JavaScript modules, no build step |
| `data` | missions, dialogue, weapons, rooms, credits |
| `assets` | packed models, sounds, voices and textures |
| `vendor` | three.js and Rapier |

## Credits

Every third-party sound, texture, model source, font and motion clip is listed with its author and licence in `data/credits`.
