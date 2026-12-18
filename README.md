# Play-Along Studio

Turns MIDI and Guitar Pro files into play-along videos: the chord now, the chord next, where it sits on the neck, the scale, the chart and every part in the song. Export them as MP4. Everything runs in the browser and no file leaves your computer.

## Put it online with GitHub Pages

1. Put everything in this folder at the top of a repository (`index.html` must be at the top level).
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**, and save.
4. After a minute or two the page is at `https://<your name>.github.io/<repository>/`.

There is nothing to build or install. To try it on your own computer, run `python -m http.server` in this folder and open <http://localhost:8000>. Opening `index.html` by double-clicking does not work, because browsers block modules in pages opened that way.

## What it does

- **Library**: 5,650 items, ready to play. Click one, or add a whole set.
  - 2,000 progressions: 500 each of Andalusian cadence, blues, bluegrass and jazz.
  - 500 more songs: 50 each of rock, pop, funk, soul and R&B, reggae and ska, country, metal, Latin, lo-fi and folk.
  - 2,000 guitar lessons: 500 each on scales, melodic patterns, intervals and chords. Each has a guitar that shows the notes, then your turn over the band.
  - 110 Christmas tracks and 40 Chopin demos.
- **Studio**: write your own songs on a timeline. Sections run across, instruments down. Place chords in bars from a palette or by typing, switch instruments on and off in each section, draw a melody on a piano roll, and pick from 79 bands. Any library progression can be opened there and changed.
- **Drum loops**: 1,000 loops in 20 styles, from rock and funk to bossa, flamenco and waltz. Play them from the Library or, in the Studio, listen, drop one on any section, and change it step by step. The video shows the pattern as a step diagram that lights up as it plays. The same Drum pattern diagram can be added to any song with drums under Layout.
- **Transpose**: one song or every song, by half steps or all into the same key. Library songs and lessons get fresh guitar shapes in the new key.
- **Import** `.mid .midi .gp3 .gp4 .gp5 .gpx .gp`: single files, many files, a folder or a `.zip`. A Guitar Pro file and a MIDI file with the same name become one song.
- **Your own recording as the soundtrack**: an MP3 with the same name is attached by itself, or add one under Sound. It is lined up with the notes, even when it plays at another tempo.
- **Look**: four polished looks and 99 styled ones.
- **Layout**: move, resize, add and remove panels: chord names, chart, neck, tab, chord diagrams, lesson steps, and notes on guitar, bass, piano, ukulele, mandolin and banjo. Choose which instruments are on screen.
- **Board**: which notes show, what is written on them, their size, frets, tuning, left-handed, colours and text size.
- **Sound**: real recorded instruments, practice speed, which instruments you hear, a mixer, and the MIDI Polish effects from EasyMix Studio.
- **Song**: title, key, scale and every chord can be corrected. Library songs can be saved as MIDI files.
- **Export**: MP4. By default the app tests the computer and picks the sharpest picture, up to 1080p, that it can finish in about 5 minutes per video. Or choose 720p, 1080p or 1440p at 24, 30 or 60 frames per second yourself. Whole songs, the first 5 minutes, one section, every section, or all checked songs in one go.
- **Reset all**, at the top, puts every setting back and empties the song list. Songs written in the Studio stay under My songs in the Library.

Keys: space plays and pauses, left and right arrows jump 5 seconds, Home goes to the start, F is full screen.

Use a current Chrome or Edge on a computer for the quickest exports. They can also save a batch straight into a folder you pick. Keep the tab open while it exports.

## Change things

- `js/styles.js`: every look is one row in a table (colours, typefaces, backdrop, chord ring, finish).
- `js/panels.js`: the panels and the default layout.
- `js/polish.js`: the sound effects and recipes.
- `js/charts.js`: the progressions and songs. `js/lessons.js`: the lessons. `js/carols.js`: the Christmas tunes. `js/compose.js`: the band that plays them all. `js/studio.js`: the Studio. `js/loops.js`: the drum loops.
- `examples/`: the Chopin demos and the open-source Christmas MIDI files.

Thumbnails in `thumbs/` are pictures of the looks and do not update by themselves.

## Credits and licences

| Part | By | Licence |
| --- | --- | --- |
| Example songs, MIDI Polish (ported from EasyMix Studio) | Jack Orville Rose Jr | the author's own |
| Style names, colours and type choices, reworked for this screen | [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab); Memphis Diorama by EianLu, Crayon World 3D by 2nd1st | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) for the style guides. Videos you make are yours |
| Guitar Pro reading and synthesiser | [alphaTab 1.9.0](https://github.com/CoderLine/alphaTab) | MPL-2.0. Changed here: the limit of 1,000 bars is raised to 20,000 and four internal classes are exported. Readable source in `vendor/src/` |
| MP4 writing | [Mediabunny 1.66.8](https://github.com/Vanilagy/mediabunny) and its AAC encoder | MPL-2.0, and see `licenses/aac-encoder` |
| Instrument sounds (`vendor/band.sf3`) | Piano: "Salamander Grand Piano V3" by Alexander Holm. Drums: "MuldjordKit" by Lars Muldjord. Others: see `licenses/SOUNDS.md` | CC BY 3.0, CC BY 4.0, CC0 and MIT |
| Christmas MIDI files (`examples/christmas/`) | [Nottingham Music Database](https://github.com/jukedeck/nottingham-dataset), cleaned by Jukedeck | GPL-3.0, text in that folder |
| Christmas band arrangements | public domain tunes, written out and arranged for this project | the author's own |
| Typefaces in `fonts/` | their designers, via [Fontsource](https://fontsource.org) | SIL Open Font License 1.1 |

Full texts are in `licenses/`.
