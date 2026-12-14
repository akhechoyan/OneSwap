# One Swap · Club Edition

CMPS 3002 · Program 7 · GenAI Practice

## Project Overview

One Swap is a daily estimation game. You get a target and eight choices with their values hidden. Pick three, check the combined total, then decide whether to keep your picks or risk one swap. If your three states add up to 49 million people and the target is 50 million, would you change one?

I kept seeing videos of people racing from one Wikipedia article to another using only the links on each page. I’d catch myself figuring out how to get from Marshawn Lynch to Alexander the Great before the person in the video made their first click. I also liked how quickly I could start playing along with trivia games like Krillion. I wanted to build something that would get people doing the same thing.

I chose One Swap because even someone who has no idea how many people live in Michigan might have a good reason to swap it for another state. The fun is deciding whether you trust that guess enough to risk a score you already like. For the design, I drew inspiration from a Russian quiz show I enjoy, *Что? Где? Когда?* (*What? Where? When?*). The felt table, sealed envelopes and spinning pointer give each round a little suspense before the question appears.

This edition includes **10 categories, 35 datasets and 1,761 entries**. Daily gives everyone the same puzzle for that UTC date. Practice lets you choose a category and question type for unlimited rounds.

![Desktop question screen](screenshots/desktop-1440-question.jpg)

## Setup and Run Instructions

**Prerequisites.** Use a modern browser with JavaScript enabled. The game has been tested in a Chromium-based browser.

**Installation.** No installation commands are required to play. The game, artwork and data are bundled in `index.html`. Once you have that file, you can play offline without a server, account or API key.

### Run locally

1. On GitHub, select **Code → Download ZIP** and extract the archive. If you already have the project folder, open it.
2. Double-click `index.html` in the project root, or drag it into a browser window.
3. Choose **Practice** to try a round without affecting your Daily score. Leave **Any question** selected or choose a specific question type.
4. Click **Spin the Table**. The pointer should land on a category and reveal a target and eight choices.

### Optional developer commands

Run these commands from the project root. Python 3 is used to rebuild the game. Collecting fresh data also requires `curl` and internet access. The automated tests run with Node.js or JavaScriptCore (`jsc`). On macOS, if `jsc` is unavailable on your PATH, use the full executable path shown in the table if present.

| Task | Command |
|---|---|
| Rebuild after editing the source or regenerating datasets | `python3 build.py` |
| Collect data using cached responses when available | `python3 -I tools/collect_data.py` |
| Download fresh data | `python3 -I tools/collect_data.py --refresh` |
| Test the built game with Node.js | `node oneswap.test.js` |
| Test with JavaScriptCore on macOS | `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc oneswap.test.js` |
| Generate the data quality report | `jsc tools/quality_report.js > DATA_REPORT.md` |
| Generate sample questions for review | `jsc tools/sample_questions.js > data/review_sample.md` |

If you change the data or generator, update `VERSION` in `src/engine.js` before rebuilding. Run the tests after rebuilding so they check the version that players open.

## Tech Stack

| Technology | Role |
|---|---|
| HTML and CSS | Page structure, responsive layout and scorecard styling |
| Vanilla JavaScript | Daily rotation, question generation, game state, scoring and animation |
| Inline SVG and Web Audio API | Original table artwork, pointer and optional sound effects |
| Embedded JSON and browser `localStorage` | Reference data, saved Daily progress and statistics |
| Python 3 standard library and `curl` | Build and data collection tools using `html.parser`, `json`, `csv` and `zipfile` |
| Node.js or JavaScriptCore | Automated tests outside the browser |

The browser game uses no third-party frameworks or libraries. The build embeds the scripts and data so the browser can open the file directly from disk.

## How to Play

1. **Spin the Table.** The question card shows the target, units and reference date.
2. **Choose three** of the eight options by clicking the cards or pressing keys 1–8.
3. **Check Total.** You see your sum and its distance from the target. Going over and under count equally.
4. **Keep original** to finish, or select a card to take out and another to bring in. You can cancel before pressing **Confirm swap**. A confirmed swap is final.
5. **Read the scorecard.** Compare your trio with the best possible result. The scorecard shows your rank, exact values, source links and details such as serving sizes and birth dates.

## Project Structure

```
OneSwap/
  index.html            ← the game: one self-contained file (≈220 KB)
  README.md             ← setup, rules and technical documentation
  AI_LOG.md             ← AI tools, workflow and reflection
  oneswap.test.js       ← automated tests (Node or macOS JavaScriptCore)
  build.py              ← bundles src/ → index.html
  DATA_REPORT.md        ← generated data quality report
  src/engine.js         ← pure logic: validation, generation, rotation, scoring, state machine, storage
  src/table.js          ← quiz-table SVG, spin animation, synthesised sound
  src/app.js            ← UI controller: input → engine → save → render
  src/datasets.json     ← generated by tools/collect_data.py (do not edit by hand)
  src/styles.css, src/template.html
  tools/collect_data.py ← fetches sources, computes values, writes src/datasets.json
  tools/sources.py      ← source adapters (World Bank, Wikipedia, Wikidata, USDA, AnAge) with caching
  tools/wikitable.py    ← Wikipedia table parser (rowspan/colspan aware)
  tools/catalog.py      ← editorial choices only: entities, tiers, labels (no numbers)
  tools/quality_report.js, tools/sample_questions.js
  data/build_log.txt    ← every entry excluded during collection, and why
  data/REVIEW.md        ← independent review of 97 generated questions
  screenshots/
```

## Category Structure

The ten table sectors are fixed: **World, America, Movies, Food, Sports, Celebrities, Money, History, Landmarks, Animals**. Each category holds several datasets (question types), 35 in all, with 1,761 entries covering 1,102 distinct entities. See `DATA_REPORT.md` for the full breakdown.

| Category | Question types |
|---|---|
| World | Population (2023), land area, GDP (2023) |
| America | State population (2020 census), state land area, electoral votes, years as a state, city population (2020 census) |
| Movies | Worldwide box office, running time, years since release |
| Food | Fast-food calories, sugar, protein, fruit calories (per stated serving) |
| Sports | World Series titles, team age, NBA championships, all-time Summer Olympic medals, Paris 2024 medals, athlete ages |
| Celebrities | Ages of actors, musicians and public figures calculated from birth dates |
| Money | Company revenue, company age |
| History | Age at death, presidents' age at first inauguration, days as president, years since famous events |
| Landmarks | Height of famous structures, years since opening, mountain heights |
| Animals | Record lifespan, typical adult weight |

## Data Pipeline

`tools/catalog.py` defines the entities, familiarity tiers and display labels. `tools/collect_data.py` retrieves the underlying values from the following sources.

| Source | Used for |
|---|---|
| [World Bank Open Data API](https://data.worldbank.org/) | Country population, land area, GDP (2023) |
| English Wikipedia tables (via the MediaWiki API, pinned to a revision with `oldid`) | Census populations, state areas, electoral votes, admission dates, city populations, box office, NBA and World Series titles, Olympic medal tables, company revenue |
| [Wikidata](https://www.wikidata.org/) (SPARQL) | Birth and death dates, film runtimes and release years, founding years, event years, structure heights, mountain elevations, presidential terms |
| [USDA FoodData Central, SR Legacy](https://fdc.nal.usda.gov/) | Nutrients per 100 g × the USDA portion weight |
| [AnAge (Human Ageing Genomic Resources)](https://genomics.senescence.info/species/) | Maximum recorded longevity, adult body mass |

### Data rules

- **Fixed snapshots.** Responses are cached in `data/snapshots/` (about 14 MB, excluded from the ZIP and recreated by the collection script). Wikipedia links point at the exact revision used.
- **No silent guesses.** An entry is excluded, and listed in `data/build_log.txt`, when its source has no value, several conflicting values (for example a building with both roof and tip heights), or an imprecise birth date.
- **No mixed definitions.** Each dataset uses one year, one method and one unit. Food datasets state the serving for every item. Money is nominal US dollars.
- **Date-based values are computed at play time.**
  - Ages use full years from the birth date to the puzzle’s UTC date. The celebrity dataset includes people with no recorded death in the snapshot.
  - Years since an event equal the puzzle year minus the event year.
- **Substitutions.** The following datasets were dropped during review.
  - Super Bowl wins, because the small range of values produced too many tied trios.
  - Caffeine (too few items).
  - Company workforce (no basis for estimating).

## Puzzle Generation

The game selects a category, a dataset and eight entries, then tests candidate targets. The spin reveals the chosen category.

1. **Daily rotation (deterministic by UTC date).**
   - Days run in blocks of 10. Each block is a seeded shuffle of the 10 categories, and no category falls on two consecutive days.
   - Within a category, its n-th appearance uses a seeded ordering of its datasets, so every dataset is used before any repeats, and never the same one twice in a row.
   - Each dataset appearance starts from a different slice of a seeded entry ordering. Back-to-back puzzles of the same dataset share 1.4 of 8 entries on average.
2. **Recognisability tiers.** Tier A means extremely recognisable. Tier B means familiar to many. Every board has at least 6 tier-A cards, at most 2 tier-B cards and no tier C.
3. **Variety filter.**
   - At most one pair of equal values (small-count sets such as championships allow up to 3).
   - At most one near-equal pair (within 1%).
   - The largest value is at most 3× the second largest.
   - The smallest value is below 80% of the largest.
4. **Round targets.** Candidates are the middle-ranked trio sums (ranks 11–46 of 56), rounded to a dataset step (5 years, 10 minutes…) or to 2 significant digits (49 million people, $4.1 trillion). The game abbreviates large numbers on screen and uses exact values for scoring and the scorecard.
5. **Mathematical quality** (strict level). A strict target must meet all three conditions.

   - there is a unique optimal trio, within 2% of the target.
   - 5–27 trios (fewer than half) are within 10%.
   - at least 3 "competitive" trios are within 5%, and no single card is in all of them.
6. **Swap quality.** For all 56 starting trios, all 15 one-card replacements are evaluated. A target is rejected if more than 4 non-optimal trios are "trapped" (no single swap improves them). On average, 96.4% of starting trios can be improved by one swap.
7. **Bounded fallbacks.** There are 120 strict deals, then 120 relaxed deals (unique ≤2% optimum, 3–27 near trios), then up to three derived retry seeds, each still deterministic.
   - Over 7,000 report boards, 0.3% used the relaxed level and 1 used a retry seed.
   - Generation takes about 0.05 ms per board.

## Combinatorial Optimisation and Scoring

Choosing 3 of 8 cards gives 8 × 7 × 6 ÷ 3! = **56 unordered trios**. The engine can score every trio and find the best one exactly.

- `error = |sum − target|`
- `rank = 1 + (number of trios with a strictly smaller error)`. Ties share a rank.
- `score = round(1000 × (56 − rank) / 55)`

Rank 1 earns 1,000 points and rank 56 earns 0. Rank measures how your trio compares with the other combinations on that board.

## State Machine

`READY → SPINNING → SELECTING → TOTAL_REVEALED`

Keeping the original trio moves directly to `RESULTS`. Entering `SWAPPING` allows the player to cancel and return to `TOTAL_REVEALED` or confirm and advance to `RESULTS`.

`engine.transition(state, action)` is the only way state changes. An illegal action (a double click, a click during the spin, a second swap, an out-of-range card) returns the same state object, so the UI ignores it. A timer completes the spin even if animation frames never arrive, and reduced-motion users skip the animation entirely.

## Testing

The tests read the engine and data from the built `index.html` and independently calculate expected totals, rankings, ages and swap outcomes. The reported test run for this edition recorded **82,071 checks passed and 0 failed**.

- **Data.**
  - 10 categories with the exact names, ≥ 30 datasets and ≥ 1,000 entries.
  - Every dataset has complete metadata, https sources, ≥ 8 tier-A entries, unique labels and valid values for its kind.
  - 20 deliberately broken datasets are each rejected.
- **Dates.** Birthday edges, leap-day births, ages advancing over time, and "years since" arithmetic.
- **1,100 consecutive Dailies.** Each board is checked for:
  - the same puzzle in a fresh engine instance and a dataset matching the selected category.
  - correct resolved card values, tier limits and variety rules.
  - all 56 totals, a unique optimum within 2%, the within-10% range and round targets.
  - the competitive-trio rules and the full 56 × 15 swap analysis.
- **Rotation.** Every category in each 10-day block, never on consecutive days. Every dataset is used, every dataset in a cycle comes before any repeat, a category never repeats its previous dataset, and entry overlap stays low.
- **Practice.** 120 boards for every one of the 35 datasets (4,200 boards) with the same checks. Dataset selection is honoured, and "Any question" covers all of a category's datasets.
- **Performance.** 1,100 Dailies plus 4,200 Practice boards generate in well under a second (thresholds are asserted).
- **Regression fixture.** TX, FL, MI, GA, OH, NC, IL, CA with a target of 50,000,000 gives Texas + Georgia + Michigan = 49,934,744, error 65,256, rank 1, score 1,000.
- **Rules and storage.** Ties, symmetric over and under, score bounds, invalid cards and actions, every illegal transition, cancel, swap, worsening swap, keep, and no second swap. Also persistence, corrupt and blocked storage, streaks, statistics, UTC rollover, practice isolation and engine purity.

### Browser checks

The Chromium-based browser checks covered the following scenarios.

- A full Daily round with a swap. The score, rank and saved history matched an independent recomputation in the page.
- A Practice round using the dataset selector, with storage untouched.
- A reload after results, a 375×812 layout with no horizontal overflow and Check Total visible, the sources modal (10 categories, 35 links), opening the file directly from disk, and no console errors.

## Known Limitations

- **Coverage gaps.** Values are a snapshot from 2026-12-14. Wikipedia-based figures (box office, revenue) can change at the source. Entries with conflicting source values are excluded, which removes some famous items (e.g. Empire State Building height, Jaws runtime).
- **Snapshot assumptions.**
  - Celebrity ages assume the person was alive at the snapshot. Later deaths are not tracked.
  - Restaurant recipes have changed since the USDA SR Legacy release (2018).
- **Puzzle quality.** Presidents' inauguration ages cluster tightly, so about 20% of those boards use the relaxed quality level. Mid-table Olympic countries are hard to estimate.
- **Editorial judgement.** An AI review of 97 questions assessed familiarity tiers (`data/REVIEW.md`). These ratings have yet to be tested with players.
- **Data refresh.** Changing the data changes the Daily puzzles. Bump `VERSION` in `src/engine.js` whenever the data or generator changes, so old saves never clash.
- **Testing.** Browser testing ran only in a Chromium-based engine. Safari and Firefox are unverified. The images in `screenshots/` predate the content upgrade (layout unchanged, older question text).
- **Daily reset.** The Daily resets at 00:00 UTC. Progress is stored per browser in `localStorage`. If storage is blocked the game stays playable and shows a notice.
