# Recognisability review of generated questions

**Method.** `tools/sample_questions.js` printed 97 generated questions to `data/review_sample.md`: 60 consecutive Dailies from 2026-12-14, plus one Practice question per dataset. The sample was then reviewed independently, by a separate AI agent with no access to the generator code. It judged each question for a general American adult audience and reported entries and question types to demote, remove or fix. It did not look values up.

**Result before fixes.** About 65 of the 97 questions were judged good as-is. The rest had at least one obscure entry, or came from a weak question type.

**Changes made from the review** (all in `tools/catalog.py` / `tools/collect_data.py`, then rebuilt):

| Finding | Action |
|---|---|
| Obscure "A" entries (e.g. Mount Kosciuszko, Longs Peak, McKesson, Cigna, Petronas Towers, Tim Cook) | Demoted to tier B, so at most 2 of them appear on a board. |
| Chinese state firms and commodity traders in revenue (State Grid, Sinopec, Trafigura…) | Removed. Revenue now keeps only an editorial list of familiar companies. |
| Company workforce: players have no basis for estimating it | Dataset dropped. |
| Caffeine: the pool was too small, so Daily and Practice boards repeated | Dataset dropped. |
| Super Bowl wins/appearances: values 1–6 cannot give a unique best trio | Dropped before the review. Replaced by World Series titles and team age. |
| Landmarks whose "opening" year is ambiguous (Sagrada Família, Notre-Dame, Cologne Cathedral, Neuschwanstein, Madison Square Garden), plus Milad Tower and Bank of America Tower | Removed. |
| Misleading founding years (PepsiCo merger year, Marvel), renamed Twitter, California Gold Rush start year | Removed. |
| Puerto Rico listed as a country | Removed from World datasets. |
| World Series labels "Houston Colt Astros", "Red Sox", "Philadelphia Athletics" | Relabelled Houston Astros, Boston Red Sox, Athletics (franchise totals). |
| 2025–26 films whose grosses are still changing | Excluded from box office. |

**Kept with caveats.** The reviewer queried three values: KFC breast at 490 kcal, horse at 300 kg, and record lifespans. These come straight from USDA and AnAge, and the dataset notes say exactly what each number means: the USDA portion weight, AnAge's typical adult mass, and the maximum recorded lifespan. The Olympic medal sets are harder for mid-table countries; they remain, with those countries mostly tier B.
