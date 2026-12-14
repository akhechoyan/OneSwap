# One Swap | GenAI development log

## How I chose the game

I kept seeing videos of people trying to get from one Wikipedia page to another using only the links in each article. One example I had in mind was getting from Marshawn Lynch to Alexander the Great. Half the fun of watching was trying to figure out which link I would click next. I wanted to build a game that gave people that same urge to play along.

I started by asking ChatGPT about games like Krillion and other short trivia games people were building with AI. My first idea was a Wikipedia race that would calculate the fewest clicks needed to reach the destination. Once I saw how many versions of that game already existed, I asked what other kinds of trivia games might be worth making.

ChatGPT suggested One Swap. You pick three of eight options to get as close as possible to a target. You see the combined total, then decide whether to keep it or replace one pick. What sold me was that last decision. If I picked three states and came within a few hundred thousand people of 50 million, would I risk changing one?

## Tools and models

| Tool | Model | How I used it |
|---|---|---|
| ChatGPT and Codex | GPT-6.3 Astra | Brainstorming, building prototypes, drafting prompts for Claude, reviewing files and editing this reflection |
| Claude Cowork and Claude Code desktop | Claude Opus 5.5 (`claude-opus-5-5`) | Rebuilding the game, collecting data, writing tests, checking the interface and drafting documentation |

## Development process

**First prototype.** I asked Codex to build a playable version using US state populations. I wanted a new question every day without having to research and enter the numbers myself. Codex used 2020 Census figures and made the date determine the daily puzzle. It then expanded the prototype to ten datasets in `OneSwap-Play.html`.

**Working with Claude.** I used ChatGPT to turn our discussion into a specification and gave Claude both the prompt and the working game. Claude separated the game logic from the interface, added a way to cancel a swap, improved screen-reader feedback and wrote automated tests.

**Design and rebuild.** The first design felt generic. I asked Codex to draw inspiration from a Russian quiz show I like, *Что? Где? Когда?* (*What? Where? When?*). Codex created `OneSwap-Club.html` with a green felt table, sealed envelopes and a spinning pointer. I liked the look, but that version didn't work reliably when I tried it. I gave Claude the earlier prototype as a reference for how the game should play and the Club Edition as a reference for how it should look.

Claude rebuilt the game around six stages that control which actions are allowed. For example, canceling a swap returns you to the original total, while confirming it ends the round. The game also chooses the daily puzzle before the pointer spins, so the animation can't change the outcome.

**Content and difficulty.** When I asked how the sources rotated, I realized that every NFL question would draw from one season of passing yards. I wanted casual players to be able to reason through a question. I asked for more familiar choices, round targets and several question types per category. Claude's report for the content update describes Python scripts that collected data, checks for ambiguous values and a separate AI review of 97 questions for difficulty.

**Testing.** When I asked Codex to review the submission, it found that the original test script still opened the old game. Codex adapted the tests to read the rebuilt engine directly from `index.html`. Those tests covered 1,000 daily puzzles, 200 practice boards and every legal swap on a sample board. Claude separately reported browser testing and 82,071 checks on the later content update.

## My contribution

I chose the concept, kept the scope to a single-player game, suggested the quiz-show theme and flagged problems with the redesign and question difficulty. I used each version to decide what to ask for next. Codex and Claude generated most of the code, artwork, data collection scripts, tests and documentation. I also used ChatGPT to help draft this reflection from our conversation.

## Reflection

The biggest thing I learned was that a puzzle can have a perfectly good mathematical answer and still be a bad trivia question. At first, I was mostly concerned with whether the numbers were accurate and whether the computer could find the best answer. I hadn't thought much about what a player could actually do after seeing their first total.

There are 56 ways to choose three cards from eight. Once I lock in my picks, I can replace any one of three cards with one of the five remaining cards. That leaves only 15 possible swaps. The best trio might already be out of reach. That helped me understand why it was worth checking how often a player could improve from each starting position.

I also learned to ask which version the AI had tested. A long list of passing checks sounded convincing until we discovered the file mismatch. Next time, I'd keep one clearly labeled working version and run the same short playthrough after each major change.

I'd also give a few classmates the same puzzle and ask them to talk through their swap. If they can explain why they think a different pick would get them closer, even when they're wrong, that's the kind of game I wanted to build.
