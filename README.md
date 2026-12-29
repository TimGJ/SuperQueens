# Superqueens

An interactive N-Queens and Superqueens visualiser for boards from 1×1 to 24×24.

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
solutions at 16 bytes each (about 225 MiB plus browser overhead).

Above 16×16, the worker keeps counting with BigInt but stores only the first
5 million placements (about 76 MiB). Exhaustive enumeration is impractical
at the largest sizes. Use Stop and browse once the worker finds a solution.
This ends the search at the latest reported batch. Partial unique counts
include only canonical representatives already encountered. The gallery
filter applies to stored placements only.

## Tests

Run `node --test solver.test.mjs` with Node.js 24. The tests compare board sets
and symmetry counts with an independent enumerator through size 9 and exercise
packed storage across batches at size 16. Both 24×24 modes are checked up to the first valid placement.

## Outstanding

GitHub Pages deployment and custom domain configuration are deferred.
