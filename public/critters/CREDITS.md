# Third party art

Six animated GIFs used for empty, waiting and welcome states. All six came
from Pixabay and are covered by the Pixabay Content License, which allows
commercial use and does not require attribution. The sources are recorded
anyway, because a file with no provenance is a file nobody can re-check.

License: https://pixabay.com/service/license-summary/

| File | Source page |
| --- | --- |
| giraffe-peek.gif | https://pixabay.com/gifs/giraffe-animal-peek-smile-laugh-13982/ |
| puppy-sleep.gif | https://pixabay.com/gifs/dog-pet-tail-wag-sleeping-puppy-9746/ |
| parrot-dance.gif | https://pixabay.com/gifs/dancing-bird-cute-happy-parrot-27562/ |
| paws-trail.gif | https://pixabay.com/gifs/paws-cat-foot-trace-stamp-pattern-25466/ |
| penguin-wave.gif | https://pixabay.com/gifs/penguin-animal-wildlife-hello-wave-10607/ |
| dog-jump.gif | https://pixabay.com/gifs/dog-pet-happy-jump-jolly-animal-15422/ |

None of these ship as downloaded. Each was cut from 512px and up to 100
frames down to 240px and a third of the frames, then requantised against a
single palette per clip with one index held back for transparency. That is
what takes the set from 4.1 MB to 415 KB. The script that did it is not kept
here; the numbers above are enough to redo it from the source pages.

The two interview lobby clips were cut harder, because both are soft shaded
art that compresses badly. The penguin walks on, waves and walks off over 213
frames; only the 68 frame wave in the middle is kept, since it repeats
exactly and loops without a seam. That was then cut to a quarter of its
frames, 180px wide and 96 colours, 2.4 MB to 142 KB. The dog keeps a third
of its 42 frames at 200px and 64 colours, 0.9 MB to 145 KB. Its crop keeps
the bottom edge flat, so the clip can sit on a line and read as climbing
over it.

A fifth candidate, a dancing bear, was downloaded and dropped. Its artwork
carries a white sticker border that cannot be separated from the drawing, and
it read as a halo on the dark theme.

The duck in ../duck-celebrate.gif is not from here. It is generated from the
same path data as the DuckMascot component and belongs to this project.
