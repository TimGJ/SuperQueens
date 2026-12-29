# SuperQueens

An interactive N-Queens and Superqueens visualiser for boards from 1×1 to 20×20.

## Run locally

From the repository root run

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open http://localhost:8080/ in a modern browser. Use HTTP so the browser can load
the module worker. No build, dependencies or external services are needed.

## Explore the search

The initial board shows an example. Start search replaces it with the search in
progress. Pause stops playback while the worker continues computing. Step shows
one event at a time. Skip animation switches to live counts for the current run.
The speed slider defaults to 6 steps per second. Use the arrow keys for fine
adjustments from one step every two seconds up to 100 steps per second.
Instant skips playback for this and subsequent runs until you change the speed.

Reset stops the worker and clears the board. Changing size or piece resets the run.

The solver tracks occupied columns and diagonals with bit masks. Superqueens also
attack with knight moves. If the full target fails, the search reduces it by one
and allows empty rows anywhere. Normal queens always retain the full target.

The first 3,000 events are recorded for playback, followed by periodic samples.
The log retains the latest 80 messages. Once complete, browse with the arrows
or enter a solution number. Unique only selects the lexicographically first
board under the eight rotations and reflections of the square.

Large searches can take time and memory. The 16×16 Queen case stores 14,772,512
solutions at 12 bytes each (about 169 MiB plus browser overhead).

Boards from 17×17 to 20×20 can take a very long time to finish. The solver
counts all solutions but retains only the first five million for browsing.

## Tests

Run `node --test solver.test.mjs` with Node.js 24. The tests compare board sets
and symmetry counts with an independent enumerator through size 9 and exercise
packed storage across batches at size 16. Both modes are tested up to the first valid 20×20 placement.

## GitHub Pages

The project site targets https://timgj.github.io/SuperQueens/. Only the contents
of `public/` belong on the `gh-pages` branch. Relative asset and worker URLs
allow the same files to run locally and under the project path.

In Settings → Pages, use **Deploy from a branch**, **gh-pages**, **/ (root)**.
To publish a tested revision from a clean main branch, run

```sh
node --test solver.test.mjs
git push origin main
git subtree push --prefix=public origin gh-pages
```

## Outstanding

Custom domain configuration is deferred.
