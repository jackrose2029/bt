# Play-Along Studio

Turns MIDI and Guitar Pro files into play-along videos: the chord now, the chord next, where it sits on the neck, the scale, the chart and every part in the song. Export them as MP4. Everything runs in the browser and no file leaves your computer.

## Put it online with GitHub Pages

1. Put everything in this folder at the top of a repository (`index.html` must be at the top level).
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**, and save.
4. After a minute or two the page is at `https://<your name>.github.io/<repository>/`.

There is nothing to build or install. To try it on your own computer, run `python -m http.server` in this folder and open <http://localhost:8000>. Opening `index.html` by double-clicking does not work, because browsers block modules in pages opened that way.

## What it does

- **Import** `.mid .midi .gp3 .gp4 .gp5 .gpx .gp`: single files, many files, a folder or a `.zip`. A Guitar Pro file and a MIDI file with the same name become one song, and you can switch between them.
- **Your own recording as the soundtrack**: an MP3 with the same name is attached by itself, or add one under Sound. It is lined up with the notes, including when it plays at another tempo, and you can correct the start and tempo by hand.
- **Song sheets**: a `Song Sheet.txt` in the folder supplies the written chords. Without one, chords come from the file's chord names or are worked out from the notes. Correct them under Song.
- **99 looks**, one click each, under Look.
- **Layout**: move, resize, add, duplicate and remove panels, then save the arrangement. *Every instrument, live* shows an animated neck, keyboard or drum kit for every part.
- **Sound**: mute, solo and level for each part, and the MIDI Polish effects and recipes from EasyMix Studio.
- **Export**: 720p, 1080p or 1440p at 24, 30 or 60 frames per second. The whole song, one section, every section as its own file, or all checked songs in one go.

Keys: space plays and pauses, left and right arrows jump 5 seconds, Home goes to the start, F is full screen.

Use a current Chrome or Edge on a computer for the quickest exports. They can also save a batch straight into a folder you pick. Keep the tab open while it exports.

## Change things

- `js/styles.js`: every look is one row in a table (colours, typefaces, backdrop, chord ring, finish).
- `js/panels.js`: the panels and the default layout.
- `js/polish.js`: the sound effects and recipes.
- `examples/`: the songs under Examples.

Thumbnails in `thumbs/` are pictures of the looks and do not update by themselves.

## Credits and licences

| Part | By | Licence |
| --- | --- | --- |
| Example songs, MIDI Polish (ported from EasyMix Studio) | Jack Orville Rose Jr | the author's own |
| Style names, colours and type choices, reworked for this screen | [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab); Memphis Diorama by EianLu, Crayon World 3D by 2nd1st | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) for the style guides. Videos you make are yours |
| Guitar Pro reading and synthesiser | [alphaTab 1.9.0](https://github.com/CoderLine/alphaTab) | MPL-2.0. Changed here: the limit of 1,000 bars is raised to 20,000 and four internal classes are exported. Readable source in `vendor/src/` |
| MP4 writing | [Mediabunny 1.66.8](https://github.com/Vanilagy/mediabunny) and its AAC encoder | MPL-2.0, and see `licenses/aac-encoder` |
| Instrument sounds (`vendor/band.sf3`) | FluidR3 Mono, Frank Wen and Michael Cowgill | MIT |
| Typefaces in `fonts/` | their designers, via [Fontsource](https://fontsource.org) | SIL Open Font License 1.1 |

Full texts are in `licenses/`.
