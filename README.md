# Between the filings

One page that turns a company's MCA filings into a story a business owner can understand in a minute. It's for CAs, lawyers and business owners.

**Live page:** https://between-the-filings.vercel.app

The sample company, Tarangini Packaging Private Limited, and all its figures are made up. Its records are in [filings.json](public/samples/filings.json).

![The top of the page on a laptop: a headline about Tarangini Packaging, three key numbers, and a bar chart of revenue by year. A note above the 2023-24 bar offers ₹8.91 lakh as filed or ₹8.91 crore as our reading. A panel beside the chart shows that year's story and its filing.](docs/screenshot.png)

## What it does

- **Tells the story.** A headline, three key numbers, charts of revenue and profit, and a list of what was filed each year.
- **Shows its sources.** Every figure opens to show the filing ID, the date, and the value and unit as filed.
- **Points out problems in the records.** It says what it found and what it did about each one.
- **Lets readers disagree.** Three fixes are judgement calls. Each has a choice between our reading and another option, and the whole page updates.
- **Suggests questions to ask the company**, ready to copy.
- **Opens other files.** The file stays in the browser and is never uploaded.

## What it finds in the sample file

| Problem | Filing IDs | What the page does |
|---|---|---|
| 2023-24 figures look wrong | S1239 | Reads them in crore, not lakh. Readers can switch. |
| Two versions of the 2021-22 accounts | S1166, S1171 | Uses the later one, S1171. Readers can switch. |
| Loan repayment dated before the loan | S1190, S1102 | Leaves the repayment out of every year. Readers can switch. |
| No accounts for 2020-21 | None | Leaves the year blank. |
| No annual return for five years | None | Shows no number of shareholders for those years. |
| Amounts in rupees, lakh and crore | All 10 accounts records | Converts every amount to rupees. |
| A date written day first | S1081 | Reads 29/10/2019 as 29 Oct 2019. |
| The same filing listed twice | S1081 | Counts it once. |
| File ends before the 2024-25 annual return was due | S1266 is the last filing | Doesn't count the return as missing. |
| Filings out of date order | S1129, S1190 | Sorts by filed date and keeps the original positions. |
| 2019-20 accounts filed 74 days after the usual date | S1129 | Points it out, and says that year had extra time. |
| First year is short, at 264 days | S1001 | Doesn't compare the next year's revenue with it. |

The reasons behind the main choices are in [DECISIONS.md](DECISIONS.md).

## Try it

1. On the revenue chart, pick "As filed: lakh" for 2023-24. The bars, the headline and the rest of the page change with it.
2. Select any year to see its story and its filings as they were filed. "Previous year" and "Next year" move through the years.
3. Under "Where we made a judgement", try the other two choices.
4. At the end of the page, open the Empty, Broken and Very long samples, or a file of your own.

## Run it

You need Node.js 22.12 or later in version 22, any version 24, or version 26 and up.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the page on your computer |
| `npm test` | Runs the tests |
| `npm run build` | Checks the types and builds the page into `dist/` |

## How it works

The page uses React, TypeScript and Vite, with no backend, AI or chart library. The logic is in `src/engine/`, which has no React in it. The same file always gives the same story.

Here is what happens to S1239, the 2023-24 accounts. The file gives its unit as "lakhs", revenue as 8.91 and profit as 0.77.

| Step | What it does to S1239 |
|---|---|
| 1. `parse.ts` | Checks the record and reads it as accounts. |
| 2. `normalise.ts` | Converts revenue to ₹8,91,000 and profit to ₹77,000, and keeps the filed values. |
| 3. `detect.ts` | Sees that revenue is less than 1/20 of both nearest years, ₹6.38 crore and ₹11.25 crore. Only crore fits between them, so it suggests crore. |
| 4. `decide.ts` | Applies the reader's choice of unit. |
| 5. `narrate/` | Writes the text to match. |

| Choice | What the reader sees for 2023-24 |
|---|---|
| Our reading: crore | Revenue ₹8.91 crore and profit ₹77 lakh, marked "Our reading". Revenue rose 39.7%. |
| As filed: lakh | Revenue ₹8.91 lakh and profit ₹77,000, marked "Looks wrong". Revenue fell 98.6%. |

Changing a choice runs only steps 4 and 5 again. The original file is never changed.

## Where to make changes

| To change | Open |
|---|---|
| A sentence in the headline | [headline.ts](src/engine/narrate/headline.ts) |
| The bar colour | [styles.css](src/styles.css) |
| How money is shown | [format.ts](src/format.ts) |
| Add a new check | [detect.ts](src/engine/detect.ts), plus its type in [types.ts](src/engine/types.ts) and its wording in [findings.ts](src/engine/narrate/findings.ts) |

## Known limits

- It has only been tested on made-up files, not real MCA filings.
- It can miss a wrong unit when two years next to each other are both wrong.
- It was checked in Edge at widths from 320px to 2560px. It hasn't been tested on real phones, in Safari or Firefox, or with a screen reader.

## How it was made

I planned the project and reviewed each step in a Claude chat, and built it with Claude Code, following the rules in `CLAUDE.md`. The chats are in `ai-chats/`. Two design skills are in `.claude/skills/`:

- **unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0, for the page design.
- **break-ui** from [Emil Kowalski's skills](https://github.com/emilkowalski/skills), MIT, for testing with difficult data.
