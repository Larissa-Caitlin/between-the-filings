# FileSure internship project plan

> Model: claude-opus-5-6 | Created: 2026-12-27 16:08 | Link: https://claude.ai/chat/95fb62de-f8fa-3adf-9451-c535961402ff

## User (2026-12-27 16:11)

I have been selected to design a project under 72 hours for a comapany called Filesure the company basically is about like it conatins records,fillings and details about all the listed companies The goal is to get selected for the internship at the same develop an unique solution an angle where no one has voiced out yet or discovered flaws . Firstly lets understand the goal or the project and json fillings and then map out a plan the entire design from the folder structure to submitting the work 

## Assistant (2026-12-27 16:13)

I'll pull the actual filings JSON first, since the plan depends on what's hidden in it.

**[Tool: mcp__memory__memory_read]** Read memory

**[Tool: WebFetch]** Read a page

**[Tool: Bash]** Ran a command

Got the data. Next I'll run the numbers instead of eyeballing them, and check FileSure's own site, competitors and the filing rules so the angle holds up.

**[Tool: Bash]** Ran a command

**[Tool: WebFetch]** Read a page

**[Tool: WebSearch]** Searched the web

**[Tool: WebSearch]** Searched the web

**[Tool: WebSearch]** Searched the web

**[Tool: mcp__widgets__chart_display_v0]** Showed a chart

That one short bar is your project. Read literally, this company lost 98.6% of its revenue in 2023-24 and then grew 12,522% the next year. Neither happened: one filing says "lakhs" where it almost certainly means "crores".

## 1. The goal

FileSure sells trust in records, and they planted errors and will check which ones you found. So the page has to tell the story, and also show what you corrected, how sure you are, and what you can't know.

You have about 55 hours, not 72. The deadline is Tue 29 Dec, 11:59 pm.

## 2. What the filings say

Tarangini Packaging started in July 2016 with ₹1 lakh capital and two directors. Revenue went from ₹18.4 lakh to ₹11.25 crore over nine financial years. It made losses in 2016-17 and 2019-20.

| Problem | How to handle it |
|---|---|
| **Certain** | |
| Amounts are in rupees, lakhs and crores | Convert everything to rupees |
| S1081 appears twice, once dated `29/10/2019` | Fix the date, merge, and say so |
| 2021-22 has two versions (₹402.9 lakh, then ₹412.9 lakh "Revised") | Use the revised one, show both. Profit fell from ₹31.5 to ₹29.8 lakh |
| **Judgement calls** | |
| 2023-24 says ₹8.91 **lakh** | Read as crore: it fits between ₹6.38 and ₹11.25 crore |
| Loan "repaid" June 2019, but registered January 2020 | Flag it and don't guess a date. Its ID falls between December 2022 and October 2023 filings, so the date is probably wrong |
| **Can't be fixed** | |
| 2020-21 accounts are missing | Leave a visible gap. Never draw a line through it |
| Annual returns exist for only 3 of 9 years | Shareholders went from 2 to 5, but we can't say when |

**Traps that careless submissions may fall into**
- **Blaming Covid for the 2019-20 loss.** That year ended on 31 March 2020, days after lockdown began. The data gives no cause, so don't invent one.
- **Calling the 2019-20 accounts late.** They look 74 days late against the usual 30 October date. But registrars gave companies an automatic three extra months for that year's AGM, so they may well have been on time.
- **Calling 2025-26 overdue.** The no-extra-fee window for those accounts runs to 31 December 2026.
- **Treating 2016-17 as a full year.** It covers under nine months, so the 2017-18 growth figure is inflated.

## 3. The angle: judgement calls you can undo

Many applicants will probably build a timeline, a chart and a list of issues. FileSure already ties its figures to source filings, so "every number has a source" isn't new to them. Tofler's FAQ answers doubts about its data by sending people back to the MCA website.

Your page would let the reader **disagree**. Each judgement call has a switch: "Our reading / As filed". Flip it and the headline, chart and story all change. Every figure is marked *As filed*, *Converted*, *Our reading* or *Missing*. The page ends with questions to ask the company, which is what a CA or lawyer needs next.

I didn't find this in the material I checked, but I can't see other applicants' work, so don't claim "first ever" in the video.

Your security background gives you a second point: treat the uploaded file as untrusted. Process it only in the browser, cap its size, and never render its text as HTML.

## 4. The page, top to bottom

1. One-sentence story and three key numbers
2. Revenue and profit chart, with the gap visible
3. Year-by-year timeline
4. "What we found in the records", with the switches
5. "What these filings can't tell you", plus the questions to ask
6. "Try another file": upload, or samples for empty, broken and very long

I'd use a light theme, although you usually prefer dark. CAs and lawyers read this like a document, and may print it.

## 5. Architecture

I suggest React, TypeScript and Vite on Vercel, with no backend and no AI at runtime. The same file should always give the same story.

```
filesure-story/
├─ public/samples/       filings, empty, broken, very-long (.json)
├─ src/
│  ├─ engine/            no UI code in here
│  │  ├─ parse.ts        is this valid? what's unusable?
│  │  ├─ normalise.ts    dates, units, duplicates
│  │  ├─ detect.ts       finds problems, one rule each
│  │  ├─ decide.ts       applies the reader's switches
│  │  └─ narrate.ts      facts → sentences
│  ├─ components/        Headline, Chart, Timeline, Findings, Questions, FilePicker
│  └─ App.tsx
├─ tests/                one test per problem above
├─ ai-chats/             01-planning.md, 02-build.md …
├─ CLAUDE.md             rules for Claude Code
├─ DECISIONS.md          what you chose, and what you rejected
└─ README.md
```

The flow is parse → normalise → detect → decide → narrate → screen. For the video, trace S1239 (₹8.91 lakh) through it.

## 6. Schedule

| When | Do | Done when |
|---|---|---|
| **Sun evening** | Download the JSON, create the repo, deploy a blank page, test one chat export | Live link opens in incognito |
| **Sun night** | Engine and tests | All problems detected |
| **Mon morning** | Headline, chart, timeline | A friend gets the story in a minute |
| **Mon afternoon** | Switches, questions, file picker | Flipping a switch updates everything |
| **Mon night** | Phone at 360px, keyboard, bad files | Nothing breaks |
| **Tue morning** | README, export all chats | Your messages show in full |
| **Tue afternoon** | Video, then submit by 6 pm | Every link checked while signed out |

## 7. Two things that affect your score

- **This chat is part of your submission.** They want every conversation, unedited, and AI steering is the biggest block at 35 points. Push back on me, make the choices and give reasons. "Build it all" will score badly.
- **Keep a "what the AI got wrong" note as you go.** The video needs a real example. I won't write you a script, since reading from one disqualifies you.

I read the JSON through a web reader because my workspace couldn't download it. Build from your own downloaded copy, and check it against the table above.

## Your call before we build

1. Do you agree with the "undo our judgement" angle, or would you change it?
2. Should ₹8.91 lakh be corrected by default, or shown as filed with a warning? I'd correct it and label it clearly.
3. Are you comfortable explaining and editing React live in the interview? If not, plain TypeScript is safer.

## User (2026-12-27 17:27)

The JSON is a list of official documents that one company filed with the government (MCA) over about 9 years. Each record is one filing, and when you read them in date order they tell you the company's history.

**What each record has**

- `id`: the filing's reference number
- `form`: the kind of filing
- `filed`: the date it was submitted
- `financial_year`: the year the filing covers. In India that runs April to March, so "2018-19" means Apr 2018 to Mar 2019. It's `null` for one-off events.
- The other fields depend on the form type

**The form types, in plain words**

| Form in the JSON | What it means | Real MCA form |
|---|---|---|
| Incorporation | The company was created | SPICe+ |
| Accounts | That year's revenue and profit | AOC-4 |
| Annual return | Yearly summary, here just the shareholder count | MGT-7 |
| Share allotment | The company issued new shares to raise money | PAS-3 |
| Loan registered | It borrowed from a bank against its assets | CHG-1 |
| Loan repaid | That loan was cleared | CHG-4 |
| Director joined / left | Change in who runs the company | DIR-12 |

**The actual story (amounts converted to lakhs)**

| Year | What happened |
|---|---|
| Jul 2016 | Tarangini Packaging started with ₹1 lakh capital. Directors: Meera Joshi and Arvind Rao |
| FY16-17 | First year: revenue 18.4L, loss 3.1L. Normal for a new company |
| FY17-18 | Revenue jumped to 96.4L, first profit (4.1L) |
| Feb 2019 | Raised 45L by issuing 15,000 shares (₹300 each), so new investors came in |
| FY18-19 | Revenue 214.7L, profit 18.2L |
| Jan 2020 | Took a ₹1.2 crore bank loan |
| FY19-20 | Revenue dipped to 198.3L, loss of 22.6L. This year ended March 2020, right as COVID hit |
| Dec 2020 | Arvind Rao left and Farah Khan joined as director |
| FY20-21 | No accounts filed (missing) |
| FY21-22 | Recovered: revenue 412.9L, profit 29.8L (revised figures) |
| FY22-23 | Revenue 638L (6.38 crore), profit 54L. Now 5 shareholders |
| FY23-24 | Says 8.91 lakhs, which is almost certainly 8.91 crore (891L), profit about 77L |
| FY24-25 | Revenue 1124.6L (about 11.2 crore), profit 102.3L |

**In one line:** a small packaging company grew from about ₹18 lakh to ₹11 crore in revenue in 8 years. It had one bad year around COVID, raised money from investors, took and repaid a bank loan, and changed one director.

That one-liner is basically what your page's summary at the top should say. A business owner should get exactly that in the first 10 seconds, then scroll down for the details and the data problems.

## Assistant (2026-12-27 17:27)

Your reading is right, and so are the amounts. I'd use the form table on the page as plain-word labels. But the one-liner says a few things the filings don't prove, and it's the sentence reviewers will read first.

| Your line | Problem | Safer wording |
|---|---|---|
| "One bad year around COVID" | There were two loss years, 2016-17 and 2019-20. The second ended days after lockdown began, and no filing gives a cause | "Losses in 2016-17 and 2019-20" |
| "Raised money from investors", "new investors came in" | We only know that 15,000 shares were issued. The existing two shareholders could have bought them | "Raised ₹45 lakh by issuing shares" |
| "Took and repaid a bank loan" | The repayment is dated June 2019, seven months **before** the loan was registered. This is one of the data problems, and your table leaves it out | "A ₹1.2 crore loan, with a repayment date that doesn't add up" |
| "Now 5 shareholders" | That's from the 2022-23 return, and there are no later ones | "5 shareholders as of 2022-23" |
| "Recovered" in 2021-22 | With 2020-21 missing, we don't know when it recovered | "Back in profit by 2021-22" |

**Also fix these:**
- **Dates:** `filed` is when the form was submitted, not when the event happened. Write "loan registered, Jan 2020", not "took a loan in Jan 2020".
- **Incorporation form:** SPICe+ only arrived in 2020, so it can't be the form for a 2016 company. Just say "Incorporation".
- **Missing from your table:** the S1081 duplicate with its odd date format, and the six missing annual returns.

**The headline I'd use:**

> Tarangini Packaging grew from ₹18.4 lakh in revenue in 2016-17 to ₹11.25 crore in 2024-25, with losses in two years. One year's accounts are missing, and we corrected the unit on another.

It's still a 10-second read, but every word traces to a filing. It also tells the reader early that the records have problems, which is what makes your page different from a normal summary.

This gives us a rule for `narrate.ts`: **the page can say what was filed, but never why it happened.** Put it in `CLAUDE.md` so Claude Code follows it too. The COVID line is also a good example for your video of a claim that sounds right but isn't supported. If an AI helped write that summary, export that chat too, because they want every one.

**Before we build, I still need your call on:**
1. **Angle:** do you want the "Our reading / As filed" switches, or something different?
2. **2023-24:** you read it as ₹8.91 crore, and I agree. Should the page show that by default, with a clear "corrected" label?
3. **Stack:** can you edit React live in the interview, or would plain TypeScript be safer?

Give a short reason with each answer. Those reasons can go straight into `DECISIONS.md`, and they show reviewers that you're the one steering.

## User (2026-12-27 17:58)

1st list out the challenges from the json file

## Assistant (2026-12-27 17:58)

There are 11: seven are errors or gaps in the data, and four are traps where the data is fine but easy to misread.

**Errors and gaps**

| # | Challenge | Where | Why it matters |
|---|---|---|---|
| 1 | **Mixed units:** rupees, lakhs and crores | S1014 is in rupees, S1204 in crores, the rest in lakhs | Plotted as they are, 18,40,000 would dwarf 6.38, although 6.38 crore is the bigger amount |
| 2 | **Wrong unit:** revenue of 8.91 "lakhs" | S1239 (2023-24) | Shows a 98.6% crash that almost certainly never happened. It should be crores |
| 3 | **Duplicate filing** | S1081 appears twice | 2018-19 could be counted twice |
| 4 | **Different date format:** `29/10/2019` | One copy of S1081 | Can break sorting, or show as "Invalid Date" |
| 5 | **Two versions of one year** | S1166 and S1171 (2021-22) | Revenue went from 402.9 to 412.9 lakh and profit from 31.5 to 29.8 lakh. You have to pick one and say why |
| 6 | **Impossible order:** loan repaid before it was registered | S1190 (June 2019) and S1102 (January 2020) | At least one date is probably wrong, and the file doesn't say which |
| 7 | **Missing filings** | No accounts for 2020-21. No annual returns for 2018-19 to 2021-22, 2023-24 or 2024-25 | We don't know that year's results, or when shareholders went from 2 to 5 |

**Traps**

| # | Challenge | Where | Why it matters |
|---|---|---|---|
| 8 | **Records aren't in date order** | S1129 and S1190 | Going down the list gives the wrong story, so sort by date |
| 9 | **Looks late, may not be** | S1129, filed 12 January 2021 | It's 74 days past the usual date, but deadlines were extended that year |
| 10 | **Short first year** | S1014 (2016-17) | It covers under nine months, so growth into 2017-18 looks bigger than it was |
| 11 | **No reasons given** | Whole file | It never says why the 2019-20 loss happened or why Arvind Rao left, so the page shouldn't guess |

The hardest are **2, 6 and 7**. Code can fix 1, 3, 4 and 8 with simple rules, and 5 needs one clear rule: use the latest version. But 2 and 6 need a judgement you can defend, and 7 can't be fixed at all, only shown honestly.

I think 1 to 7 are the ones FileSure most likely planted, so those must be on the page. The other four show you read the file carefully.

Next, we can decide how the page handles each one, starting with 2 and 6.

## User (2026-12-27 18:02)

Give me the project structure 1st

## Assistant (2026-12-27 18:02)

This assumes React, TypeScript and Vite. If you'd rather use plain TypeScript, only `components/` and the two `.tsx` files change.

```
filesure-story/
├─ public/
│  └─ samples/
│     ├─ filings.json          the original file, never edited
│     ├─ empty.json            no filings
│     ├─ broken.json           invalid JSON, missing fields
│     └─ very-long.json        hundreds of filings, long names
│
├─ src/
│  ├─ engine/                  all the logic, no UI
│  │  ├─ types.ts              what a filing, finding and story look like
│  │  ├─ parse.ts              checks the file is usable
│  │  ├─ normalise.ts          units, dates, sorting (1, 4, 8)
│  │  ├─ detect.ts             finds problems (2, 3, 5, 6, 7, 9, 10)
│  │  ├─ decide.ts             applies our reading, or "as filed"
│  │  ├─ narrate.ts            turns facts into sentences (11)
│  │  └─ index.ts              runs the steps in order
│  │
│  ├─ components/
│  │  ├─ Headline.tsx          one-line story and key numbers
│  │  ├─ Chart.tsx             revenue and profit
│  │  ├─ Timeline.tsx          year by year
│  │  ├─ Findings.tsx          problems, with switches
│  │  ├─ Questions.tsx         what to ask the company
│  │  ├─ FilePicker.tsx        upload or try a sample
│  │  └─ Message.tsx           empty and error screens
│  │
│  ├─ format.ts                ₹, lakh/crore and date display
│  ├─ styles.css               colours, spacing, phone layout
│  ├─ App.tsx                  connects the engine to the screen
│  └─ main.tsx                 starts the app
│
├─ tests/
│  └─ engine.test.ts           at least one test per challenge
│
├─ ai-chats/                   every AI chat, as .md
├─ CLAUDE.md                   rules Claude Code must follow
├─ DECISIONS.md                what you chose and why
├─ README.md
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

The numbers in brackets are the challenges from the last list.

**How data moves through it**

```
JSON → parse → normalise → detect → decide → narrate → screen
                                       ↑                  │
                                       └── reader flips ──┘
                                            a switch
```

**Why it's set up this way**
- **`engine/` is separate from `components/`:** you can test the logic without opening the page. If a number is wrong, you know to look in the engine.
- **`detect` is separate from `decide`:** finding a problem and choosing what to do about it are different jobs. This is what lets a reader undo our choice.
- **The original file is never edited:** fixes happen in code, so you can always show "filed as" next to "we read it as".
- **There's no backend:** it's one page reading one file, so a server would only add things that can break.

If they ask for a live change in the interview, this also tells you where to go: wording is in `narrate.ts`, a new check goes in `detect.ts`, and the look is in `styles.css`.

The next step is `CLAUDE.md`, because Claude Code should have its rules before it writes any code. Should I draft it from what we've agreed so far, or do you want to write the first version yourself?

## User (2026-12-27 18:02)

We will be building it claude code so give accurate exact prompts so it creates the same thing there .

## Assistant (2026-12-27 18:03)

Paste these one at a time and commit after each. Claude Code won't produce the exact same code every run, so the prompts fix what matters: the file structure, the rules and the expected numbers, which the tests check.

You haven't picked yet, so I assumed React, the undo switches, and ₹8.91 **crore** by default. Change those lines if you disagree.

**Before you start:** make a folder called `filesure-story`, save FileSure's JSON in it as `filings.json`, and open it in VS Code.

## Prompt 1: Setup and rules

```text
I'm building a one-page site for a take-home project. It turns one made-up company's MCA filings (filings.json in this folder) into a story a business owner understands in a minute. The readers are CAs, lawyers and business owners. The page also shows the problems in the data and lets readers undo our judgement calls.

Read filings.json first. Then set up React + TypeScript + Vite with Vitest, using this structure:

public/samples/   filings.json (move the original here, never edit it)
src/engine/       types.ts, parse.ts, normalise.ts, detect.ts, decide.ts, narrate.ts, index.ts
src/components/   Headline, Chart, Timeline, Findings, Questions, FilePicker, Message (.tsx)
src/              format.ts, styles.css, App.tsx, main.tsx
tests/            engine.test.ts
ai-chats/         empty, with .gitkeep
root              CLAUDE.md, DECISIONS.md, README.md

Put these rules in CLAUDE.md:
1. Say what was filed, never why it happened. Don't link any result to COVID or to a director leaving.
2. "filed" is the submission date, not the event date. Write "loan registered", not "took a loan".
3. Never edit the original JSON. Every correction keeps the filed value and the filing ID.
4. Never fill in, estimate or draw a line through a missing year.
5. engine/ has no React and no UI code. Components do no calculations.
6. Store money as whole rupees. Convert only for display, in format.ts.
7. No backend, no AI calls, no chart library. The same file must always give the same story.
8. Treat uploaded files as untrusted. Never use dangerouslySetInnerHTML.
9. Never hardcode this company's name, years, figures or filing IDs in src/.
10. Use plain English and short sentences.

Only do the setup, with placeholder files. Run the build, then stop and show me the file tree.
```

**Check:** the build passes and `filings.json` is unchanged.

## Prompt 2: Reading and cleaning the data

```text
Build types.ts, parse.ts, normalise.ts and format.ts. No UI yet.

parse.ts
- Handle an empty file, invalid JSON, a missing or non-array "filings", and an empty list, each with a clear plain-English message.
- If one record is bad, skip it and report it. Don't reject the whole file.
- Reject files over 2 MB.

normalise.ts
- Convert rupees, lakhs and crores to whole rupees. Round to avoid decimal errors. An unknown unit is reported, never guessed.
- Accept YYYY-MM-DD and DD/MM/YYYY. Reject impossible dates like 31/02/2020.
- Sort by filed date, but remember each record's original position.
- Keep the original value next to every converted one.

format.ts
- Below 1 crore, show lakh. From 1 crore up, show crore. Use at most 2 decimals: ₹18.4 lakh, ₹11.25 crore, -₹3.1 lakh.

Write tests for all of this, including: S1014 revenue = 1840000 rupees, S1204 revenue = 63800000 rupees, and both S1081 dates = 2019-10-29. Run them and show me the results.
```

**Check:** all tests pass.

## Prompt 3: Finding problems and applying decisions

```text
Build detect.ts, decide.ts and index.ts. detect.ts only finds problems. decide.ts chooses what to do about them.

detect.ts, one small function per rule:
- Duplicate: same ID and same content after cleaning. Merge and report it. If the ID matches but the content differs, keep both and flag a conflict.
- Revised accounts: more than one Accounts filing for the same year.
- Suspicious unit: revenue is less than 1/20 or more than 20 times BOTH the nearest filed years, and another unit would bring it in line with them. Don't flag the first or last year.
- Impossible order: a loan repaid before the same lender's loan for the same amount was registered.
- Missing filings: any gap in Accounts or Annual returns between the first and last accounts year.
- Out of order: records whose list position doesn't match date order.
- Late accounts: filed after 30 October following the year end. Ignore revised filings. For 2019-20, say it looks late but may not be, because registrars extended that year's AGM deadline by three months.
- Short first year: incorporated after 1 April of the first accounts year.

Each finding has: id, type, filing IDs, title, what we found, what we did, and a status of "fixed", "our reading" or "can't be fixed".

decide.ts, three kinds of switch, on by default:
- Suspicious unit: use the likely unit / use the unit as filed
- Revised accounts: use the latest version / use the first version
- Impossible loan date: mark the repayment date as unclear / show it as filed
decide() must be a pure function: same filings + same switches = same result.

Test against filings.json:
- S1081 is merged into one record
- 2021-22 uses 41290000 revenue and 2980000 profit. Switch off: 40290000 and 3150000
- 2023-24 uses 89100000 revenue and 7700000 profit. Switch off: 891000 and 77000
- S1239 is the only suspicious unit
- S1190 and S1102 are flagged as an impossible order
- Accounts are missing for 2020-21 only
- Annual returns are missing for 2018-19, 2019-20, 2020-21, 2021-22, 2023-24 and 2024-25
- S1129 is 74 days past 30 October, and is the only late one
- 2016-17 is flagged as a short first year

If a test fails, fix the code, not the expected number. If you think an expected number is wrong, stop and tell me.
```

**Check:** run `npm test` yourself. This is the most important step.

## Prompt 4: Writing the story

```text
Build narrate.ts. It turns the decided data into text using templates, not AI.

It returns:
1. A headline. With all switches on, for filings.json, it should read exactly:
"Tarangini Packaging grew from ₹18.4 lakh in revenue in 2016-17 to ₹11.25 crore in 2024-25, with losses in two years. One year's accounts are missing, and we corrected the unit on another."
If the unit switch is off, the last part must no longer say we corrected it.
2. Three key numbers: latest revenue, latest profit, and number of loss years.
3. One entry per financial year, with revenue, profit, change from the previous year, events filed in that year, and the filing IDs behind them. A missing year gets its own entry that says no accounts were found. Don't show a growth figure across a missing year or from a short first year.
4. "What these filings can't tell you", and questions to ask the company, both based on the findings.

Handle companies that shrank, have one year of accounts, or have none. Drop "Private Limited" from the name in the headline only.

Test the headline with the unit switch on and off, and test that no text contains "COVID" or "because". Then print the full story so I can read it.
```

**Check:** read every sentence and ask, "Which filing proves this?"

## Prompt 5: The page

```text
Build the components, App.tsx and styles.css. The order is: Headline, Chart, Timeline, Findings, "What these filings can't tell you" with Questions, then FilePicker.

Behaviour
- The page opens with filings.json already loaded.
- Findings are grouped as Fixed, Our reading, and Can't be fixed. Each "Our reading" item has a switch labelled "Our reading / As filed".
- Flipping a switch updates the headline, key numbers, chart and timeline straight away. Briefly highlight what changed.
- Figures carry a small label where needed: Converted, Our reading or Missing. Selecting a figure shows the filed value, unit, filing ID and date.

Chart (our own SVG)
- Revenue bars, with profit in a separate panel below on its own scale. Losses go below the zero line.
- 2020-21 is a visible hatched gap labelled "Not filed".
- Add a "View as table" option.

Design
- Light theme that feels like a clear, trustworthy document. No gradients, emojis or decorative icons.
- Background #F6F8FA, cards #FFFFFF, text #16202E, accent #0B5D66, loss #B3372F, "our reading" #8A5A00 on #FFF4D6.
- IBM Plex Sans, installed through @fontsource, with tabular numbers.
- Body text at least 16px. Never use colour alone to show meaning.

Phone
- Design for 360px first, then laptop. No sideways scrolling. Touch targets at least 44px.

Everything works by keyboard with visible focus. Respect prefers-reduced-motion. Start the dev server when done.
```

**Check:** flip the 2023-24 switch. The bar should collapse and the headline should change.

## Prompt 6: Bad files and security

```text
Finish FilePicker and Message, and make the page safe with any file.

- Upload by button or drag and drop, plus sample buttons: Original, Empty, Broken, Very long.
- Create empty.json (no filings), broken.json (invalid JSON) and very-long.json (a made-up company with 40 years, 500+ filings and very long names) in public/samples.
- Every error says what went wrong and what to do next, with a button back to the original.
- If some records were skipped, still show the story and list what was skipped and why.
- Long names wrap. Long timelines start collapsed. The chart stays readable with 40 years on a phone.
- Say near the upload button: "Your file stays in your browser. Nothing is uploaded."
- Add vercel.json with a strict Content-Security-Policy and X-Content-Type-Options: nosniff.

Add tests for a company name containing <img src=x onerror=alert(1)>, a wrong data type in revenue, an unknown form type, and a file with only one filing.
```

**Check:** try all four samples at 360px wide.

## Prompt 7: Review, in a new Claude Code chat

```text
You didn't write this code. Read CLAUDE.md, then review the project as a strict reviewer. Don't change anything yet.

1. Work out every figure from public/samples/filings.json yourself and compare it with what the page shows.
2. List any sentence the filings don't prove.
3. List any broken CLAUDE.md rule, including hardcoded company data in src/.
4. Check 360px, 768px and 1280px, keyboard use and colour contrast.
5. Try every switch combination and every sample file.

Give me a list ordered by severity, with the file and how to reproduce each problem. I'll choose what to fix.
```

## Prompt 8: Documents

```text
Write README.md: what the page does, how data flows through the engine using S1239 as the example, how to run and test it, and its known limits. Keep it short and don't oversell it.

For DECISIONS.md, don't invent my reasons. Ask me one question at a time about: the undo switches, correcting 2023-24 by default, using the revised 2021-22 accounts, not guessing the loan date, the light theme, and having no backend. Then write it from my answers.
```

Then push to a public GitHub repo, import it in Vercel, and open the live link in incognito.

**Don't stop at pasting.** Reviewers will see that I wrote these prompts, so your steering has to show in what you change and what you send in between. When something looks wrong, tell Claude Code what you saw, what you expected and why. Note each one down for the video.

Run Prompt 1 and send me the file tree or any error you get.

## User (2026-12-27 18:04)

sorry what were the questions

## Assistant (2026-12-27 18:04)

There were three, and your answers change what goes into the prompts.

**1. Do you want the undo switches?**
Where the data needs a judgement call, the reader could flip between "Our reading" and "As filed", and the whole page would update.
- **Yes:** this is what makes your page different, but it takes more work to build.
- **No:** the page just explains each fix in text. It's simpler, but closer to what others may submit.

I'd say yes.

**2. How should 2023-24 revenue appear when the page opens?**
The filing says ₹8.91 lakh, but it's almost certainly ₹8.91 crore.
- **Corrected:** show ₹8.91 crore with an "Our reading" label.
- **As filed:** show ₹8.91 lakh with a warning. The chart then opens with a crash that probably never happened.

I'd go with corrected, because a business owner may only look for a minute.

**3. React or plain TypeScript?**
In the interview, you'll have to change your page live while explaining it.
- **React:** suits the switches, because the page updates itself when one is flipped.
- **Plain TypeScript:** has fewer concepts to explain, but you'd write the update code yourself.

Pick React if you've used it before. If you haven't, go with plain TypeScript.

Reply with something like "1 yes, 2 corrected, 3 React", plus a few words on why for each. If you choose what I suggested, the prompts stay as they are and you can start with Prompt 1. If not, I'll rewrite the ones that change.

## User (2026-12-27 18:13)

1. yes but maybe seting a limit 
2.  corrected but highlighted 
3. react

## Assistant (2026-12-27 18:13)

Good choices. I took "limit" to mean **at most three switches, and only for real judgement calls**. Too many would make the page feel like a settings screen, and readers shouldn't be able to undo a plain fact like the duplicate filing. This file has exactly three: the 2023-24 unit, the revised 2021-22 accounts and the loan date.

Prompts 2, 4, 6, 7 and 8 stay the same. Make these changes to the other three.

**Prompt 1: add to the end of the CLAUDE.md rules**

```text
11. Show at most three switches, and only for judgement calls. Certain fixes (duplicates, date formats, unit conversion) never get a switch.
12. A corrected figure must always be visibly marked as corrected, wherever it appears.
```

**Prompt 3: add just before "Test against filings.json"**

```text
Switch limit:
- Return at most three switches. If a file has more judgement calls, choose the ones that change revenue or profit the most, in rupees. Calls that don't change a figure come last.
- For the rest, apply our reading and explain it in text without a switch.
- Test that filings.json gives exactly three switches, and that a file with five judgement calls still gives three.
```

**Prompt 5: replace the line that starts "Findings are grouped as" with this**

```text
- Findings are grouped as Fixed, Our reading, and Can't be fixed. Judgement calls returned with a switch get one labelled "Our reading / As filed". The others are explained in text only.
- Add one "Reset to our reading" button. Show it only when a switch has been changed.
- Highlight corrected figures. In the chart, give the bar an amber outline and an "Our reading" label. Directly below the chart, say: "2023-24 was filed as ₹8.91 lakh. We read it as ₹8.91 crore, because that fits the years on either side." Build this sentence from the data, and link it to the switch.
- Use the same amber label in the key numbers and timeline. If the switch is set to "As filed", change the label to "As filed, looks wrong".
```

The highlight means nobody can mistake our correction for the official record, which matters on a site that sells official records.

If you meant a different kind of limit, tell me before you run Prompt 3. Otherwise, start with Prompt 1 and send me the file tree it gives you.

## User (2026-12-27 18:18)

before starting i will be setting some claude skills for the frontend web page and use them while desigining

## Assistant (2026-12-27 18:19)

**[Tool: Skill]** Loaded a skill

**[Tool: WebSearch]** Searched the web

Good idea, and doing it first makes sense. Keep it to two or three skills, because more than that will start giving Claude Code conflicting advice.

**Which ones**
1. **`frontend-design`** (Anthropic's), for layout, type and colour.
2. **One accessibility skill**, for contrast, keyboard use and touch targets.
3. **Optional: a small one you write yourself**, such as `filesure-style`, with your own design choices. It's the best proof of your steering, because the decisions are yours.

**Where to put them**

Use the project folder: `.claude/skills/<skill-name>/SKILL.md`. They'll then be in your repo, where reviewers can see them. If you already have a personal skill with the same name, the personal one wins.

Read each `SKILL.md` and any scripts before you install it. A skill is a set of instructions Claude Code will follow, so treat one from a random repo like untrusted code.

**Changes to the prompts**

A design skill may push for bold, unusual visuals, while your readers need something calm and trustworthy. So say which one wins.

Add to the CLAUDE.md rules in **Prompt 1**:

```text
13. Design skills are in .claude/skills/. Use them only for work in src/components and src/styles.css. If a skill conflicts with these rules or with the design in my prompt, my rules win. Tell me about the conflict.
```

Add to the top of **Prompt 5**:

```text
Use the skills in .claude/skills/ for this step. Before writing any code, show me a short design plan: layout at 360px and 1280px, type sizes, and how corrected figures stand out. Tell me which ideas came from which skill, and anything you'd change in my design. Wait for my approval.
```

Add to the end of **Prompt 7**:

```text
6. Use the accessibility skill to check the finished page, and include what it finds in the list.
```

The approval step in Prompt 5 matters most. It gives you a real point to accept some ideas and reject others, which is what reviewers want to see in your chats.

To check the setup, type `/` in Claude Code and look for the skill names. If they aren't there, restart the session.

Keep this to about 30 minutes tonight. Prompts 1 to 4 don't need the skills, so if setup drags on, start those and come back to it before Prompt 5.

Which skills are you planning to use? Send me the names or links and I'll check them for conflicts with the design.

## User (2026-12-27 18:32)

In promt 1 does it include a folder for the skills to be added in

## Assistant (2026-12-27 18:32)

No, I missed it. Prompt 1's structure doesn't list a skills folder, and rule 13 only mentions one.

In **Prompt 1**, replace the `root` line with these two:

```text
.claude/skills/   design skills, one folder each. I add these myself. If the folder already exists, leave its contents alone
root              CLAUDE.md, DECISIONS.md, README.md
```

It should end up like this:

```
filesure-story/
├─ .claude/
│  └─ skills/
│     ├─ frontend-design/
│     │  └─ SKILL.md
│     └─ your-other-skill/
│        └─ SKILL.md
├─ public/
├─ src/
└─ ...
```

Since you're setting up the skills first, create the folder yourself now. In the VS Code terminal, inside `filesure-story`, run:

```
mkdir .claude
mkdir .claude/skills
```

Two things to check:
- **The file name and location:** each skill needs its own folder with a file named exactly `SKILL.md` inside. A `SKILL.md` placed directly in `skills/` won't be picked up.
- **Git:** make sure `.gitignore` doesn't list `.claude/`, or reviewers won't see your skills in the repo.

Then add the skills, restart Claude Code, and run Prompt 1.

## User (2026-12-27 18:39)

https://github.com/emilkowalski/skills
https://github.com/pbakaus/impeccable
https://github.com/Leonxlnx/taste-skill
https://github.com/heydamir/unslop

Check these 4 skills before setting up

## Assistant (2026-12-27 18:40)

I'll read the actual files in all four repos, including any scripts they'd run on your machine.

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

I read the main skill files in all four and searched their scripts for network calls and commands. **Install two: `unslop` and `break-ui` (from Emil's repo).** Nothing looked malicious, but I didn't read every script line by line.

| Repo | Verdict | Why |
|---|---|---|
| **heydamir/unslop** | **Use as your main design skill** | It aims for quiet layouts, one accent colour and no gradients, which suits CAs and lawyers. It also shows you a direction and waits for your approval |
| **emilkowalski/skills** | **Use only `break-ui`** | It tests empty lists, missing fields, long names and huge numbers, and FileSure judges exactly that. The repo has 17 skills, including Swift and Expo ones you don't need |
| **pbakaus/impeccable** | **Skip** | Its accessibility audit is good, but it overlaps with Unslop. It also downloads a program and can run it after every edit, with no sandbox |
| **Leonxlnx/taste-skill** | **Skip** | It's 122 MB, asks for at least eight sections on full websites, and can stop Claude Code from finishing until its own checks pass |

You also don't need `frontend-design` now, because Unslop does that job.

## Install

Run this inside `filesure-story`, with `.claude/skills` already created. It copies only the two folders you need:

```
git clone --depth 1 https://github.com/heydamir/unslop ../skill-src/unslop
git clone --depth 1 https://github.com/emilkowalski/skills ../skill-src/emil
cp -r ../skill-src/unslop/skills/unslop .claude/skills/
cp -r ../skill-src/emil/skills/break-ui .claude/skills/
```

Restart Claude Code, type `/`, and check that both names appear. Leave the credit lines in Unslop's files, because its licence requires them.

## Conflicts to block

- Unslop rewrites copy, which could change your tested headline.
- Unslop suggests rows 32 to 36px tall. Your phone rule is 44px.
- `break-ui` adds its own test switch to the page. You already have sample files for that.

## Prompt changes

**Prompt 1:** replace rule 13 with this:

```text
13. Skills are in .claude/skills/. Use unslop only for src/components and src/styles.css, and break-ui only for testing. They must never change text from narrate.ts, any figure, or src/engine. Touch targets stay at least 44px. If a skill conflicts with these rules or my prompt, my rules win. Tell me about the conflict.
```

**Prompt 5:** replace the skills paragraph at the top with this:

```text
Use the unslop skill for this step. Before writing any code, show me its five-line direction and a short plan: layout at 360px and 1280px, type sizes, and how corrected figures stand out. Keep my colours and font. Don't generate images or a story video. Wait for my approval.
```

**Prompt 6:** add this at the end:

```text
Then use the break-ui skill on the whole page. Use my sample files instead of adding its toggle. Show me its report and wait for me to choose what to fix.
```

**Prompt 7:** replace point 6 with this, since there's no separate accessibility skill now:

```text
6. Check accessibility against WCAG 2.2 AA: contrast, keyboard order, visible focus, labels, headings, and whether a screen reader can understand the chart and switches.
```

In `DECISIONS.md`, note that you compared four skill repos and rejected two, with your reasons. With your security background, not wanting a tool that downloads and runs a program is a strong one.

Once both skills show up, run Prompt 1 and send me the file tree.

## User (2026-12-27 18:42)

1st dont give all the prompts at once cause it changes after every stage

## Assistant (2026-12-27 18:42)

Agreed, one prompt at a time from now on. Ignore the later ones I sent. I'll write each new prompt after seeing what the last one produced.

**Before you run this:** `filings.json` should be in the `filesure-story` folder, and `unslop` and `break-ui` should be in `.claude/skills/`.

This is the final Prompt 1, with all the changes merged in:

```text
I'm building a one-page site for a take-home project. It turns one made-up company's MCA filings (filings.json in this folder) into a story a business owner understands in a minute. The readers are CAs, lawyers and business owners. The page also shows the problems in the data and lets readers undo our judgement calls.

Read filings.json first. Then set up React + TypeScript + Vite with Vitest, using this structure:

.claude/skills/   already there, leave its contents alone
public/samples/   filings.json (move the original here, never edit it)
src/engine/       types.ts, parse.ts, normalise.ts, detect.ts, decide.ts, narrate.ts, index.ts
src/components/   Headline, Chart, Timeline, Findings, Questions, FilePicker, Message (.tsx)
src/              format.ts, styles.css, App.tsx, main.tsx
tests/            engine.test.ts
ai-chats/         empty, with .gitkeep
root              CLAUDE.md, DECISIONS.md, README.md

Put these rules in CLAUDE.md:
1. Say what was filed, never why it happened. Don't link any result to COVID or to a director leaving.
2. "filed" is the submission date, not the event date. Write "loan registered", not "took a loan".
3. Never edit the original JSON. Every correction keeps the filed value and the filing ID.
4. Never fill in, estimate or draw a line through a missing year.
5. engine/ has no React and no UI code. Components do no calculations.
6. Store money as whole rupees. Convert only for display, in format.ts.
7. No backend, no AI calls, no chart library. The same file must always give the same story.
8. Treat uploaded files as untrusted. Never use dangerouslySetInnerHTML.
9. Never hardcode this company's name, years, figures or filing IDs in src/.
10. Use plain English and short sentences.
11. Show at most three switches, and only for judgement calls. Certain fixes (duplicates, date formats, unit conversion) never get a switch.
12. A corrected figure must always be visibly marked as corrected, wherever it appears.
13. Use the unslop skill only for src/components and src/styles.css, and break-ui only for testing. They must never change text from narrate.ts, any figure, or src/engine. Touch targets stay at least 44px. If a skill conflicts with these rules or my prompt, my rules win. Tell me about the conflict.

Only do the setup, with placeholder files. Don't write any engine logic or design yet. Make sure .gitignore covers node_modules and dist but not .claude/skills. Run the build, then stop and show me the file tree and anything you did differently from this prompt.
```

**When it finishes, check:**
1. The build passed.
2. `public/samples/filings.json` still matches the file you downloaded.
3. `CLAUDE.md` has all 13 rules.

Then commit, and send me the file tree plus anything it did differently or got wrong. I'll write Prompt 2 from that.

## User (2026-12-27 18:42)

I already passed the earlier version of prompt 1 to code

## Assistant (2026-12-27 18:42)

That's fine, don't redo it. The structure is the same, and only the rules in `CLAUDE.md` and the skills folder have changed. Let it finish, then paste this in the same chat:

```text
Some of my rules changed after I sent the setup prompt. Update the project to match. Don't redo the setup.

1. In CLAUDE.md, keep rules 1 to 10 as they are. Make sure rules 11 to 13 are exactly these, replacing any older versions:

11. Show at most three switches, and only for judgement calls. Certain fixes (duplicates, date formats, unit conversion) never get a switch.
12. A corrected figure must always be visibly marked as corrected, wherever it appears.
13. Use the unslop skill only for src/components and src/styles.css, and break-ui only for testing. They must never change text from narrate.ts, any figure, or src/engine. Touch targets stay at least 44px. If a skill conflicts with these rules or my prompt, my rules win. Tell me about the conflict.

2. Create .claude/skills/ if it doesn't exist. If it does, leave its contents alone.
3. Make sure .gitignore covers node_modules and dist, but not .claude/skills.
4. If you wrote any engine logic or page design during setup, tell me what and where. Don't remove it yet.

Run the build again. Then show me the full CLAUDE.md, the file tree, and anything you did differently from my prompts.
```

If you haven't installed the two skills yet, do it after this and restart Claude Code. They aren't needed until the design stage, so they won't hold you up.

Send me what it shows you, and I'll write the next prompt from that.

## User (2026-12-27 18:55)

A doubt install the skills 1st and get commit to git or git 1st and then skills?

## Assistant (2026-12-27 18:55)

Git first, then the skills. Your setup is already working, so commit it as a clean starting point. If something goes wrong with the skills, you can go back to it. It also keeps the skills as a separate step in your history, which is easier for reviewers to follow.

**1. Commit the setup** (skip `git init` if Claude Code already ran it)

```
git init
git status
git add .
git commit -m "Set up project structure and rules"
```

Check the `git status` list before `git add`. `node_modules` shouldn't be in it. If it is, fix `.gitignore` first.

**2. Install the two skills**

```
mkdir .claude/skills
git clone --depth 1 https://github.com/heydamir/unslop ../skill-src/unslop
git clone --depth 1 https://github.com/emilkowalski/skills ../skill-src/emil
cp -r ../skill-src/unslop/skills/unslop .claude/skills/
cp -r ../skill-src/emil/skills/break-ui .claude/skills/
```

If `mkdir` says the folder already exists, that's fine. The clones go outside your project on purpose, so you don't end up with a git repo inside your own.

**3. Commit the skills**

```
git add .claude/skills
git status
git commit -m "Add unslop and break-ui skills"
```

`git status` should list files under both `.claude/skills/unslop` and `.claude/skills/break-ui`. If nothing shows up, `.gitignore` is blocking `.claude`.

Then restart Claude Code and type `/` to check that both skills appear.

If you haven't run the rules update prompt yet, do that before step 1 so the first commit has the final rules. After that, send me the file tree and I'll write the next prompt.

## User (2026-12-27 18:57)

1st lets set up our git hub repo

## Assistant (2026-12-27 18:57)

**1. Create the repo on GitHub**

Go to github.com/new and fill in:
- **Name:** `filesure-story`
- **Description:** `Turns a company's MCA filings into a story, and shows the problems in the data`
- **Visibility:** Public, because they need to open it
- **README, .gitignore and licence:** leave all three off. You already have some of these files, and adding them here makes your first push fail.

**2. Make your first commit**

In the VS Code terminal, inside `filesure-story`:

```
git init
git status
```

Look through the list. `node_modules` and `dist` shouldn't be there. If they aren't, continue:

```
git add .
git commit -m "Set up project structure and rules"
```

If Git says "nothing to commit", Claude Code has already committed it, so go to step 3. If it asks who you are, run these with your own details, then commit again:

```
git config --global user.name "Your Name"
git config --global user.email "your-email"
```

This email will be visible in a public repo. To hide it, use the `noreply` address from GitHub's Settings > Emails.

**3. Connect and push**

```
git branch -M main
git remote add origin https://github.com/Larissa-Caitlin/filesure-story.git
git push -u origin main
```

If a browser window opens, sign in to GitHub there.

**4. Check it**

Open the repo in an incognito window. You should see `src`, `tests`, `public` and `CLAUDE.md`, but not `node_modules`.

From now on, commit and push after every stage. Your history will then show the project being built step by step, instead of one big upload at the end.

Send me the repo link or any error you get. After that, we'll add the skills as the second commit.

## User (2026-12-27 18:57)

Suggest some other names

## Assistant (2026-12-27 18:57)

My pick is **`as-filed`**. It's short, it's the label on your switches, and it hints at the main idea: what was filed versus what it really means.

Some others:

- **`our-reading`**: the other side of the switch, and it puts the focus on judgement
- **`between-the-filings`**: suggests finding the story and the gaps
- **`filing-story`**: plain, and says what it does
- **`nine-years-filed`**: memorable, but it only fits this company's file
- **`read-the-record`**: sounds trustworthy, and suits CAs and lawyers

I'd leave "filesure" out of the name, so it doesn't look like an official FileSure product.

The name will probably also be in your live link, such as `as-filed.vercel.app` if it's free, so choose one you'd be happy to say in the video.

Whichever you pick, use it as the GitHub repo name and in the remote command:

```
git remote add origin https://github.com/Larissa-Caitlin/as-filed.git
```

Your local folder can stay `filesure-story`. It doesn't have to match.

## User (2026-12-27 19:03)

error: src refspec main does not match any
error: failed to push some refs to 'https://github.com/Larissa-Caitlin/between-the-filings.git'
why am i getting this

## Assistant (2026-12-27 19:03)

This almost always means there's no commit yet. Git only creates the `main` branch properly once it has a first commit, so right now there's nothing to push. The commit step was probably skipped or failed, often because Git didn't know your name and email.

Your remote is fine, so you don't need to add it again.

**1. Check what's going on**

```
git status
```

**2. Commit**

If it says "No commits yet", run:

```
git add .
git commit -m "Set up project structure and rules"
```

Read what the commit prints. If it says "Please tell me who you are", run these with your details, then run the commit again:

```
git config --global user.name "Your Name"
git config --global user.email "your-email"
```

**3. Push**

```
git branch -M main
git push -u origin main
```

If `git status` said "nothing to commit, working tree clean" instead, you already have a commit and only the branch name is different, probably `master`. In that case, skip step 2 and just run step 3, because `git branch -M main` renames it.

If it still fails, send me the full output of `git status` and `git log --oneline`.

## User (2026-12-27 19:05)

yea ok done

## Assistant (2026-12-27 19:05)

I'll check what landed in the repo before we add anything to it.

**[Tool: Bash]** Ran a command

I checked your repo and the setup is clean:

- All 13 rules are in `CLAUDE.md`, word for word.
- The structure matches the plan, and `node_modules` isn't there.
- `filings.json` has all 19 records, and every figure matches the problems we listed. Until now I'd only read it through a web reader, so this confirms the list.
- `src/engine` has only placeholders, so nothing was built early.

**Next: add the two skills**

They aren't in the repo yet. From inside your project folder, run:

```
mkdir .claude/skills
git clone --depth 1 https://github.com/heydamir/unslop ../skill-src/unslop
git clone --depth 1 https://github.com/emilkowalski/skills ../skill-src/emil
cp -r ../skill-src/unslop/skills/unslop .claude/skills/
cp -r ../skill-src/emil/skills/break-ui .claude/skills/
```

If `mkdir` says the folder already exists, carry on.

Then commit and push:

```
git add .claude/skills
git status
git commit -m "Add unslop and break-ui skills"
git push
```

Before you commit, `git status` should list files under both `unslop` and `break-ui`.

Restart Claude Code and type `/` to check that both show up. Tell me when it's pushed, and I'll give you Prompt 2, which reads and cleans the data.

## User (2026-12-27 19:07)

Both skills are committed and pushed to `main` on [between-the-filings](https://github.com/Larissa-Caitlin/between-the-filings). GitHub has the new commit, `bcdd9a0`, and nothing is left uncommitted.

- **What went in:** only the 20 skill files, 2 for `break-ui` and 18 for `unslop`.
- **Commit message:** yours, plus a `Co-Authored-By: Claude Opus 5.6` line underneath. Tell me if you'd rather I leave that line out of future commits.
- **Licences:** the `unslop` author credit is inside its files, as its licence asks. `break-ui` is MIT, which asks for its licence text to travel with copies, but that file sits at the top of the original repository and your copy commands didn't include it. I can add it as `.claude/skills/break-ui/LICENSE` if you'd like.

## Assistant (2026-12-27 19:08)

**[Tool: Bash]** Ran a command

The skills in your repo are identical to the ones I checked.

**Reply to Claude Code first**

It's right about the licence. My copy commands missed that file. Keep the co-author line too: it's honest, and FileSure expects you to use AI.

```text
Yes, add the MIT licence as .claude/skills/break-ui/LICENSE, commit it and push. Keep the Co-Authored-By line in future commits.
```

**Then send Prompt 2: reading and cleaning the data**

```text
Build types.ts, parse.ts, normalise.ts and format.ts. No UI, and don't touch detect.ts, decide.ts or narrate.ts yet.

parse.ts takes the file's text and returns either usable records or a clear error. It never throws.
- Give a separate plain-English message for: an empty file, invalid JSON, a missing or non-list "filings", an empty list, and a file over 2 MB.
- If one record is bad, skip it, keep the rest, and report its position, its ID if it has one, and why.
- Keep records with an unknown form type and mark them as unknown.

normalise.ts
- Convert revenue and profit from rupees, lakhs or crores to whole rupees. Round to avoid decimal errors. Fields ending in _inr are already in rupees.
- If a unit is missing or unknown, report it. Never guess.
- Accept YYYY-MM-DD and DD/MM/YYYY, and reject impossible dates like 31/02/2020. Don't use the browser's own date parsing for this.
- Check that a financial year is real: 2018-19 is valid, 2018-20 isn't.
- Sort by filed date and keep each record's original position.
- Keep the filed value, unit and date text next to every converted one.
- Don't merge duplicates or correct any figure here. That comes later.

format.ts
- Below ₹1 lakh, show rupees with Indian commas: ₹77,000. From ₹1 lakh, show lakh. From ₹1 crore, show crore.
- At most 2 decimals, no trailing zeros: ₹18.4 lakh, ₹11.25 crore, -₹3.1 lakh.
- ₹99,99,999 must show as ₹1 crore, not ₹100 lakh.
- Dates show as 29 Oct 2019.

Write tests for every rule above, plus these from filings.json:
- 19 records are read and none are skipped
- S1014 revenue is 1840000
- S1204 revenue is 63800000
- S1239 revenue is 891000, exactly as filed and not corrected
- both S1081 records are dated 2019-10-29

If a test fails, fix the code, not the expected number. If you think an expected number is wrong, stop and tell me.

Run the tests and the build. Then show me a table of all 19 records in date order with the ID, filed date, form, and revenue and profit as displayed on the page. Tell me about any choice you made that I didn't specify. Don't commit until I say so.
```

**What to check in the table**
- S1190, the loan repayment, sits between 15 February 2019 and 29 October 2019.
- S1130 and S1131 come before S1129.
- S1239 still shows ₹8.91 lakh. That's correct for now, because fixing it is a later step.

Send me the table and the choices it made. If they look right, you can commit and I'll write the next prompt.

## User (2026-12-27 19:09)

So does prompt 2 invoke the skills?

## Assistant (2026-12-27 19:09)

No, and it shouldn't. Prompt 2 only reads and cleans the data, and neither skill is meant for that:

- **`unslop`** is for design, so we'll use it when we build the page.
- **`break-ui`** is for testing the finished page with difficult data, so it comes after that.

Claude Code can also load a skill by itself if it thinks one fits. That's unlikely here because Prompt 2 says "No UI", and rule 13 in `CLAUDE.md` keeps both skills away from `src/engine`.

When we reach the design stage, the prompt will name the skill directly, so you won't be relying on Claude Code to choose it.

If you see it load either skill during Prompt 2, stop it and say:

```text
Don't use any skills for this step. This is engine work only. See rule 13.
```

Go ahead and run Prompt 2 as it is.

## User (2026-12-27 19:14)

`types.ts`, `parse.ts`, `normalise.ts` and `format.ts` are built. All 109 tests and the build pass, first time, so I changed no expected numbers. Nothing is committed, and `filings.json`, `detect.ts`, `decide.ts` and `narrate.ts` are untouched.

## The 19 records in date order

| # | ID | Filed | Form | Revenue | Profit |
|---|---|---|---|---|---|
| 1 | S1001 | 11 Jul 2016 | Incorporation | – | – |
| 2 | S1014 | 28 Oct 2017 | Accounts | ₹18.4 lakh | -₹3.1 lakh |
| 3 | S1015 | 26 Nov 2017 | Annual return | – | – |
| 4 | S1042 | 30 Oct 2018 | Accounts | ₹96.4 lakh | ₹4.1 lakh |
| 5 | S1043 | 29 Nov 2018 | Annual return | – | – |
| 6 | S1077 | 15 Feb 2019 | Share allotment | – | – |
| 7 | S1190 | 30 Jun 2019 | Loan repaid | – | – |
| 8 | S1081 | 29 Oct 2019 | Accounts | ₹2.15 crore | ₹18.2 lakh |
| 9 | S1081 | 29 Oct 2019 | Accounts | ₹2.15 crore | ₹18.2 lakh |
| 10 | S1102 | 20 Jan 2020 | Loan registered | – | – |
| 11 | S1130 | 2 Dec 2020 | Director left | – | – |
| 12 | S1131 | 2 Dec 2020 | Director joined | – | – |
| 13 | S1129 | 12 Jan 2021 | Accounts | ₹1.98 crore | -₹22.6 lakh |
| 14 | S1166 | 27 Oct 2022 | Accounts | ₹4.03 crore | ₹31.5 lakh |
| 15 | S1171 | 15 Dec 2022 | Accounts | ₹4.13 crore | ₹29.8 lakh |
| 16 | S1204 | 29 Oct 2023 | Accounts | ₹6.38 crore | ₹54 lakh |
| 17 | S1205 | 28 Nov 2023 | Annual return | – | – |
| 18 | S1239 | 30 Oct 2024 | Accounts | ₹8.91 lakh | ₹77,000 |
| 19 | S1266 | 30 Oct 2025 | Accounts | ₹11.25 crore | ₹1.02 crore |

The dashes mean that filing has no such figure. Two decimals of a crore hide some detail: S1081's revenue is stored as ₹2,14,70,000 but shows as ₹2.15 crore.

## Choices I made

**Please check these two**
- **Impossible filed date:** the whole record is left out and reported, figures included, because it can't be placed in time. This happens in `normalise.ts`, so skipped records can come from either step.
- **Bad unit or financial year:** the record stays and the problem is reported. With a bad unit, the filed figure is kept but has no rupee value.

**Reading the file**
- A record is bad if its ID, form or filed date is missing, or a field we use has the wrong type, such as revenue written as `"12"`.
- If every record is bad, there is a sixth error message.
- 2 MB means 2,097,152 bytes, and exactly that size is allowed.
- Positions count from 1.
- Fields we don't recognise are ignored, including those on unknown forms.

**Converting**
- Units and form names ignore capitals and outer spaces. "Lakh" and "lakhs" both work, but "lacs" is reported as unknown.
- `05/06/2020` is always 5 June. `1/2/2020` is rejected because it lacks the zeros.
- `2018-2019` is rejected as a financial year.
- Half a rupee rounds away from zero. Amounts too large to store exactly are reported.
- Records filed on the same day keep their file order.

**Display**
- Days have no leading zero: 5 Jan 2020.
- Very large amounts use Indian commas: ₹12,34,567 crore.

`src/engine/index.ts` is still a placeholder, so the page can't use this code yet. Node.js still isn't installed either, so I used the temporary copy again.

## Assistant (2026-12-27 19:15)

The table is right: the order is correct, and S1239 still shows its filed value. But two choices need changing before you commit.

**1. Bad date:** it drops the whole record. If an Accounts filing had a typo in its date, the page would lose that year's revenue and wrongly show the year as "Not filed". The year and figures are still good, so only the date should be marked unknown.

**2. "lacs":** it's a very common spelling in India, so accepting it isn't guessing.

The other choices are fine. Paste this:

```text
The table is correct. Change two of your choices before we commit:

1. If a filed date is missing or impossible, keep the record. Set its date to unknown, keep the original date text, and report the problem. Put undated records after the dated ones, in their original order. Reason: dropping an Accounts filing over a bad date would make a filed year look missing.

2. Accept these spellings, ignoring capitals and outer spaces: rupee, rupees, lakh, lakhs, lac, lacs, crore, crores. Report anything else as unknown.

Keep your other choices. Add tests for both changes, including an Accounts record with the date 31/02/2020 that keeps its revenue, profit and financial year.

Run all the tests and the build. If the 19-record table is unchanged and everything passes, commit with the message "Read and clean the filings data" and push. Then tell me the test count and the commit ID.
```

**While it runs, install Node.js**

Claude Code says Node isn't on your laptop and that it's using a temporary copy. You need your own to open the page and run the tests, and to make live changes in the interview.

1. Download the **LTS** version from nodejs.org and install it with the default options.
2. Close VS Code completely and open it again.
3. In the terminal, inside your project, run:

```
node -v
npm install
npm test
```

You should see the same number of passing tests that Claude Code reports.

**For your video:** write down the bad date issue now. You can say what it chose, why that would make a filed year look missing, and how you had it fixed. It's a real example of what the AI got wrong.

Send me the commit ID and whether `npm test` works on your laptop, and I'll write the next prompt.

## User (2026-12-27 19:16)

Both changes are in, committed and pushed to `main`.

- **Tests:** 123 passed, none failed. The one "todo" placeholder from setup is still there.
- **Commit:** `cd9e005` (full ID `cd9e00545c0df51bfbb3eb63dba61e55b32cce99`)
- **Build:** passes.
- **19-record table:** unchanged, compared line by line with the one you approved.

**What changed**
1. **Bad dates:** a record with a missing or impossible filed date is now kept. Its date is unknown, the original text is saved, and the problem is reported. Undated records come last, in file order. The Accounts test dated 31/02/2020 keeps its revenue, profit and financial year.
2. **Units:** `lac` and `lacs` now work alongside the other six spellings. Anything else is reported as unknown.

**One case to decide:** if the filed date isn't text at all, such as the number `2020`, the whole record is still skipped and reported. You asked me to keep my other choices, so I left it. But your reason for keeping badly dated records applies here too, so I'd suggest treating it the same way.

Should I change that, so a record whose filed date isn't text is kept with an unknown date?

## Assistant (2026-12-27 19:17)

**[Tool: Bash]** Ran a command

Say yes to that. I also pulled the commit and ran it here: 123 tests pass, the build works, and the code follows your rules.

**I need to correct two things I told you earlier:**
- **Missing annual returns:** I said six were missing. The latest filing in the file is dated 30 October 2025, but the 2024-25 return wasn't due until about 29 November. So **five are missing, and one may just not have been due yet**.
- **Out-of-order records:** the ones in the wrong place are S1130, S1131 and S1190, not S1129.

There's also a gap to close. If an Accounts record is skipped because of one bad field, the page would still call that year "Not filed". The prompt below fixes that too.

**Prompt 3: finding the problems.** I've split this stage in two, so applying the fixes comes next.

```text
Yes, keep records whose filed date isn't text, with an unknown date. Also, when a record is skipped, save its form type and financial year if they can be read. Test both, then commit and push as "Keep more detail from bad records".

Then build detect.ts. It only finds problems. It doesn't fix anything, choose anything or write sentences. No UI, and don't use any skills.

Each finding has a stable ID, a type, the filing IDs and positions involved, the financial years involved, the facts needed to explain it (figures, dates, days), and a group: "fixed", "our-reading", "cant-fix" or "worth-knowing".

FIXED
- mixed-units: accounts use more than one unit.
- date-format: a date isn't written as YYYY-MM-DD.
- duplicate: same ID and same content after conversion. Ignore position and how the date was written.

OUR-READING
- revised-accounts: more than one Accounts filing for a year, after ignoring duplicates.
- suspicious-unit: use the latest version of each year. Flag a year if its revenue is less than 1/20 or more than 20 times BOTH the nearest years with figures. Suggest another unit only if exactly one puts revenue between half the smaller neighbour and twice the larger. If none fits, put it in cant-fix. Never check the first or last year, because they have only one neighbour.
- loan-order: a loan repaid before the loan with the same lender and amount was registered. Include the dates of the records just before and after the repayment in the original file.

CANT-FIX
- missing-accounts and missing-returns: years with no filing, between the first and last accounts years.
- return-not-due: a missing annual return whose usual due date is after the latest filed date in the file. Don't also count it as missing.
- unreadable: a skipped record, or a problem reported by normalise.ts. If a year's filing was skipped or has no usable figures, it's unreadable, not missing.
- conflicting-id: same ID but different content.

WORTH-KNOWING
- out-of-order: a record dated earlier than one listed before it.
- late: filed after the usual date, which is 30 October for accounts and 29 November for annual returns. Ignore revised filings and the company's first year. Include the number of days. For 2019-20 accounts, also record that the AGM deadline was extended by three months. That's a legal fact, so it can be written in the code.
- short-first-year: incorporated after 1 April of the first accounts year.

filings.json must give exactly these 12 findings and no others:
- mixed-units
- date-format: one S1081 record
- duplicate: S1081
- revised-accounts: S1166 and S1171, for 2021-22
- suspicious-unit: S1239 only, suggesting crores
- loan-order: S1190 and S1102
- missing-accounts: 2020-21
- missing-returns: 2018-19, 2019-20, 2020-21, 2021-22, 2023-24
- return-not-due: 2024-25
- out-of-order: S1130, S1131, S1190
- late: S1129, 74 days
- short-first-year: 2016-17

Also test: a clean file gives no findings, a file with one year of accounts doesn't crash, a company that really grew 10 times in a year isn't flagged, and a skipped Accounts record isn't called missing.

If a test fails, fix the code, not the expected result. If you think an expected result is wrong, stop and tell me.

Run the tests and the build. Show me the 12 findings in a table with their group and facts, plus any choice you made that I didn't specify. Don't commit detect.ts until I say so.
```

**What to check:** S1239 should be the only suspicious unit, and there should be exactly 12 findings.

Send me the table and its choices. Also tell me whether `npm test` works on your laptop now that Node is installed.

## User (2026-12-27 19:17)

WHY THE LTS

## Assistant (2026-12-27 19:17)

LTS means **Long Term Support**. It's the stable version, which keeps getting bug and security fixes for a few years.

The other option, **Current**, has the newest features. But it changes more often, and some tools may not fully support it yet.

You don't need any of those new features for this project. You need `npm install`, `npm test` and `npm run dev` to work every time, especially during the live interview. Vercel's build also normally uses an LTS version, so your laptop and the live site are more likely to behave the same.

After installing, close and reopen VS Code, then run this to check:

```
node -v
```

If it prints a version number, you're set.

## User (2026-12-27 19:22)

# Download and install fnm:
winget install Schniz.fnm

# In lieu of restarting the shell
fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression

# Download and install Node.js:
fnm install --use 26

# Verify the Node.js version:
node -v # Should print "v26.15.1".

# Verify npm version:
npm -v # Should print "11.21.3".
IS THIS IT

## Assistant (2026-12-27 19:22)

Yes, that's the official method and it's the right version: Node 26 is the current LTS. But I'd use the simpler way instead.

Those commands install **fnm**, a tool for switching between several Node versions. You only need one. fnm also needs an extra line in your PowerShell profile, or `node` stops working each time you open a new terminal. You don't want that happening in the interview.

**Do this instead.** In PowerShell, run:

```
winget install OpenJS.NodeJS.LTS
```

Or, on the same nodejs.org page, click the **Windows Installer (.msi)** button and keep the default options. Both do the same thing.

Then close VS Code completely, open it again, and run this inside your project folder:

```
node -v
npm install
npm test
```

`node -v` should print a version starting with `v26`.

If PowerShell says **"running scripts is disabled on this system"** when you run `npm`, use `npm.cmd install` and `npm.cmd test` instead. That's a common Windows setting, not a problem with your project.

If you've already run the fnm commands, nothing is broken. Just run the `winget` command above as well.

## User (2026-12-27 19:29)

We need to enable scripts on my The bad-record change is committed and pushed as `2c54b4a`. `detect.ts` is built but **not committed**: it finds exactly your 12 findings in `filings.json` and no others. All 166 tests and the build pass, and I changed no expected results. The 19-record table is unchanged.

## The 12 findings

| # | Finding | Group | Filings | Facts |
|---|---|---|---|---|
| 1 | mixed-units | fixed | All 10 Accounts records | Rupees: S1014. Crores: S1204. Lakhs: the other 8 |
| 2 | date-format | fixed | S1081 (position 7) | Filed as `29/10/2019`, read as 2019-10-29 |
| 3 | duplicate | fixed | S1081 (positions 7 and 8) | 2 copies, for 2018-19 |
| 4 | revised-accounts | our-reading | S1166, S1171 | 2021-22. 27 Oct 2022: revenue ₹4.03 crore, profit ₹31.5 lakh. 15 Dec 2022: ₹4.13 crore, ₹29.8 lakh, marked "Revised" |
| 5 | suspicious-unit | our-reading | S1239 | 2023-24. Filed as 8.91 lakhs. Nearest years: ₹6.38 crore and ₹11.25 crore. Suggests crores: ₹8.91 crore |
| 6 | loan-order | our-reading | S1190, S1102 | Sample Bank, ₹1.2 crore. Repaid 30 Jun 2019, registered 20 Jan 2020. Records either side in the file: 15 Dec 2022 and 29 Oct 2023 |
| 7 | missing-accounts | cant-fix | – | 2020-21 |
| 8 | missing-returns | cant-fix | – | 2018-19, 2019-20, 2020-21, 2021-22, 2023-24 |
| 9 | return-not-due | cant-fix | S1266 | 2024-25. Due 29 Nov 2025, latest filing 30 Oct 2025 |
| 10 | out-of-order | worth-knowing | S1130, S1131, S1190 | The first two come after S1129 (12 Jan 2021), the third after S1171 (15 Dec 2022) |
| 11 | late | worth-knowing | S1129 | 2019-20. Usual date 30 Oct 2020, filed 12 Jan 2021, 74 days. AGM deadline extended by 3 months |
| 12 | short-first-year | worth-knowing | S1001 | Incorporated 11 Jul 2016, so 2016-17 covers 264 days |

## Choices I made

**Please check these**
- **Zero revenue:** following your rule exactly, a year with zero revenue between two normal years is flagged as `suspicious-unit`, in cant-fix. No unit can explain a zero, so you may want to exclude it.
- **One figure missing:** accounts with profit but no revenue (or the reverse) aren't reported. "No usable figures" means both are missing.
- **Unknown form types:** they're kept and marked, but none of your finding types covers them, so nothing is reported.

**Years**
- "First year" means the first accounts year in the file. If the file starts partway through a company's life, lateness isn't checked for that year.
- Skipped Accounts records with a readable year count when working out the first and last years.
- If a filing's year can't be read, the missing-accounts or missing-returns finding lists it, because it may belong to one of those years.

**Revised and late filings**
- "Latest version" ignores undated filings when a dated one exists.
- Only the earliest filing for a year can be late. It isn't checked if any filing for that year is undated or was skipped, or if it's marked "Revised".

**Matching**
- The same amount in a different unit counts as the same content. A different note doesn't, so that's a conflicting ID.
- Two equal loans are paired one to one, in date order.
- A repeated ID with different content can also appear as `revised-accounts`.

**Layout**
- Mixed units, date formats, missing years, returns not due and out-of-order records are each one finding for the whole file. The rest get one each.
- The finding IDs use positions or years, such as `late:10`.

I also made small changes to `types.ts`, `parse.ts` and `normalise.ts`, so `detect.ts` can reuse the same form and unit rules.

Should I commit `detect.ts` as it is, or change any of the first three choices before that?

## Assistant (2026-12-27 19:29)

The 12 findings are exactly right. I also checked the 264 days by hand, and it's correct. Before you commit, change the three choices it asked about, plus one I got wrong: `return-not-due` belongs in "worth-knowing", because a return that wasn't due yet isn't a problem.

```text
The 12 findings are correct. Make four changes before committing:

1. Zero revenue: don't flag a year as suspicious-unit when its revenue is zero. Zero may be true, and no unit explains it. Don't use a zero year as a neighbour either.
2. One figure missing: if accounts have revenue but no profit, or the reverse, add an "unreadable" finding that says which figure is missing. Keep the figure that exists.
3. Unknown form types: add one worth-knowing finding, "unknown-form", listing the form names and filing IDs we didn't recognise.
4. Move return-not-due from cant-fix to worth-knowing.

Your other choices are fine. Add tests for all four. filings.json must still give the same 12 findings, with only the group of return-not-due changed.

If all the tests and the build pass, commit as "Find problems in the filings" and push. Tell me the test count and commit ID.
```

**Enabling scripts**

It looks like PowerShell is blocking `npm`. Run this in the VS Code terminal:

```
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Type `Y` if it asks. Then run:

```
node -v
npm install
npm test
```

This applies only to your Windows account. Scripts on your own laptop can run, but ones downloaded from the internet still need a trusted signature. Don't use `Unrestricted` or `Bypass`, because they remove that protection.

If you'd rather not change the setting, `npm.cmd install` and `npm.cmd test` work without it.

If you were seeing a different error, paste it here. Otherwise, send me the commit ID and what `npm test` shows on your laptop. Next is `decide.ts`, which applies the fixes and the three switches.

## User (2026-12-27 19:34)

All four changes are in, committed and pushed to `main`.

- **Tests:** 174 passed, none failed. The "todo" placeholder from setup is still there.
- **Commit:** `5d4f057` (full ID `5d4f0578c88c864b855b3828c9fc956c57b91577`)
- **Build:** passes.
- **`filings.json`:** the same 12 findings. I compared every fact with the version you approved, and only the group of `return-not-due` changed.

**What changed**
1. **Zero revenue:** a zero year is never flagged. It's also skipped as a neighbour, so the check moves on to the nearest year with revenue above or below zero.
2. **One figure missing:** accounts now get an `unreadable` finding marked `missing-revenue` or `missing-profit`. The figure that exists is kept and still used in the other checks. A figure of zero doesn't count as missing.
3. **Unknown forms:** one `unknown-form` finding lists each form name with its filing IDs. Names that differ only in capitals or outer spaces are listed together.
4. **`return-not-due`:** now in worth-knowing.

**Two small effects**
- Because zero years are left out, the "first" and "last" years that `suspicious-unit` never checks are now the first and last years with non-zero revenue.
- Findings now always come out in group order: fixed, our-reading, cant-fix, worth-knowing.

## Assistant (2026-12-27 19:35)

**[Tool: Bash]** Ran a command

I read `detect.ts` and ran the commit here: 174 tests pass and the build works. It has no company data written into it, and the only fixed year is the 2019-20 deadline extension, which I'd asked for.

**Prompt 4: applying the fixes and the switches**

```text
Build decide.ts and index.ts. No UI, no sentences, and don't use any skills. Don't touch narrate.ts.

decide.ts takes the cleaned filings, the findings and the reader's switch choices, and returns the data the page will show. It must be a pure function: the same input always gives the same result, and nothing passed in is changed.

SWITCHES
- Only our-reading findings can have a switch. All are on by default, which means "our reading".
- suspicious-unit: on uses the suggested unit for revenue and profit. Off uses the unit as filed. It applies only to the filing the problem was found in.
- revised-accounts: on uses the latest version. Off uses the first version.
- loan-order: on marks the repayment's date as unclear and puts it in no year. Off uses its filed date.
- Offer at most three. Rank them by the largest change in revenue or profit, in rupees, between on and off. For equal ones, keep the order of the findings. Always apply our reading to the rest, and return them as "no switch".
- Ignore choices for switches that don't exist.

YEARS
One entry for every financial year from the first to the last accounts year, with:
- status: "filed", "not-filed" or "unreadable"
- revenue and profit in rupees, each with its filed value, filed unit, filing ID and filed date
- a mark when needed: "our-reading" for a corrected unit, "looks-wrong" when that switch is off, or "revised" when there is more than one version. A figure can have more than one mark.
- the versions that weren't used
- revenue change from the year before, as a percentage. If it can't be compared, give a reason instead: first year, previous year missing, previous year was short, or previous revenue was zero or below.
- whether it was a loss
- shareholders, from that year's annual return

EVENTS
- Everything except accounts and annual returns, once per duplicate. Put each in the financial year its filed date falls in.
- Return undated and unclear ones in a separate list, never in a guessed year.
- If an event falls outside the accounts years, keep it and say so.

TOTALS
- latest year with figures, its revenue and profit, the loss years, and the directors on record after the last director filing.

index.ts has two functions: one reads a file's text once and returns the findings or a clear error. The other takes that result and the switch choices, and returns the decided data. Flipping a switch must only run the second.

Test these against filings.json:
- exactly three switches, in this order: suspicious-unit, revised-accounts, loan-order
- 9 years. 2020-21 is "not-filed" with no figures. The other 8 are "filed"
- 2023-24: revenue 89100000 and profit 7700000. Off: 891000 and 77000, marked "looks-wrong"
- 2021-22: revenue 41290000 and profit 2980000. Off: 40290000 and 3150000
- revenue change: 2018-19 +122.7%, 2019-20 -7.6%, 2022-23 +54.5%, 2023-24 +39.7%, 2024-25 +26.2%
- no revenue change for 2016-17 (first year), 2017-18 (previous year was short), 2020-21 (no figures) or 2021-22 (previous year missing)
- unit switch off: 2023-24 is -98.6% and 2024-25 is +12,521.8%
- revised switch off: 2022-23 is +58.4%
- the loan repayment is in no year. Off: it is in 2019-20
- the share allotment is in 2018-19, the loan registration in 2019-20, and both director changes in 2020-21
- loss years: 2016-17 and 2019-20
- latest: 2024-25, revenue 112460000, profit 10230000
- directors on record: Meera Joshi and Farah Khan

Also test: a file with five judgement calls still gives three switches, all 8 on/off combinations work, the input is unchanged afterwards, and files with one year or no accounts don't crash.

If a test fails, fix the code, not the expected number. If you think an expected number is wrong, stop and tell me.

Run the tests and the build. Show me the 9 years in a table with all switches on, then again with all switches off. Tell me any choice you made that I didn't specify. Don't commit until I say so.
```

**What to check**
- With all switches off, only 2021-22, 2022-23, 2023-24 and 2024-25 should look different, plus the loan repayment moving into 2019-20.
- 2022-23 and 2024-25 change only in their growth, because the year before them changed.

Send me both tables and its choices. Also, did `npm test` work on your laptop? You'll need `npm run dev` to see the page soon, so sort that out while this runs.

## User (2026-12-27 19:39)

Build decide.ts and index.ts. No UI, no sentences, and don't use any skills. Don't touch narrate.ts.

decide.ts takes the cleaned filings, the findings and the reader's switch choices, and returns the data the page will show. It must be a pure function: the same input always gives the same result, and nothing passed in is changed.

SWITCHES
- Only our-reading findings can have a switch. All are on by default, which means "our reading".
- suspicious-unit: on uses the suggested unit for revenue and profit. Off uses the unit as filed. It applies only to the filing the problem was found in.
- revised-accounts: on uses the latest version. Off uses the first version.
- loan-order: on marks the repayment's date as unclear and puts it in no year. Off uses its filed date.
- Offer at most three. Rank them by the largest change in revenue or profit, in rupees, between on and off. For equal ones, keep the order of the findings. Always apply our reading to the rest, and return them as "no switch".
- Ignore choices for switches that don't exist.

YEARS
One entry for every financial year from the first to the last accounts year, with:
- status: "filed", "not-filed" or "unreadable"
- revenue and profit in rupees, each with its filed value, filed unit, filing ID and filed date
- a mark when needed: "our-reading" for a corrected unit, "looks-wrong" when that switch is off, or "revised" when there is more than one version. A figure can have more than one mark.
- the versions that weren't used
- revenue change from the year before, as a percentage. If it can't be compared, give a reason instead: first year, previous year missing, previous year was short, or previous revenue was zero or below.
- whether it was a loss
- shareholders, from that year's annual return

EVENTS
- Everything except accounts and annual returns, once per duplicate. Put each in the financial year its filed date falls in.
- Return undated and unclear ones in a separate list, never in a guessed year.
- If an event falls outside the accounts years, keep it and say so.

TOTALS
- latest year with figures, its revenue and profit, the loss years, and the directors on record after the last director filing.

index.ts has two functions: one reads a file's text once and returns the findings or a clear error. The other takes that result and the switch choices, and returns the decided data. Flipping a switch must only run the second.

Test these against filings.json:
- exactly three switches, in this order: suspicious-unit, revised-accounts, loan-order
- 9 years. 2020-21 is "not-filed" with no figures. The other 8 are "filed"
- 2023-24: revenue 89100000 and profit 7700000. Off: 891000 and 77000, marked "looks-wrong"
- 2021-22: revenue 41290000 and profit 2980000. Off: 40290000 and 3150000
- revenue change: 2018-19 +122.7%, 2019-20 -7.6%, 2022-23 +54.5%, 2023-24 +39.7%, 2024-25 +26.2%
- no revenue change for 2016-17 (first year), 2017-18 (previous year was short), 2020-21 (no figures) or 2021-22 (previous year missing)
- unit switch off: 2023-24 is -98.6% and 2024-25 is +12,521.8%
- revised switch off: 2022-23 is +58.4%
- the loan repayment is in no year. Off: it is in 2019-20
- the share allotment is in 2018-19, the loan registration in 2019-20, and both director changes in 2020-21
- loss years: 2016-17 and 2019-20
- latest: 2024-25, revenue 112460000, profit 10230000
- directors on record: Meera Joshi and Farah Khan

Also test: a file with five judgement calls still gives three switches, all 8 on/off combinations work, the input is unchanged afterwards, and files with one year or no accounts don't crash.

If a test fails, fix the code, not the expected number. If you think an expected number is wrong, stop and tell me.

Run the tests and the build. Show me the 9 years in a table with all switches on, then again with all switches off. Tell me any choice you made that I didn't specify. Don't commit until I say so.

## Assistant (2026-12-27 19:39)

That's Prompt 4 itself, so I think you pasted it here instead of into Claude Code. I haven't built anything, because the code should come from Claude Code on your laptop. That keeps your repo and your chat history in one place.

Paste the same prompt into the Claude Code chat you've been using, with no changes.

When it finishes, copy its whole reply here:
- the two tables of 9 years, with switches on and off
- the choices it made
- the test count

Don't let it commit yet. I'll check the tables first.

While it runs, try this in the VS Code terminal:

```
npm test
```

It should show 174 passing tests, or more if Claude Code has already added new ones. A failing test in `decide` at this point only means it's still working. If you get any other error, paste it here.

## Assistant (2026-12-27 19:40)

Both tables are correct, and only the rows we expected changed. All four choices are fine too. The first one is especially good: a percentage based on a corrected figure should be marked as well.

**One thing needs fixing, and it came from my prompt.** With the switches off, 2021-22 shows ₹4.03 crore marked "revised". But that's the **original** figure, the one that was replaced later. A CA would read that label as the opposite of what it means. I'd asked for "revised" whenever a year has more than one version, which was too loose.

```text
The tables are right, and your four choices are fine. Make one change before committing:

The "revised" mark is misleading when the revised-accounts switch is off. It then sits on the first version, which is the one that was replaced. Use two marks instead:
- "revised": the figure comes from the latest version, and an earlier one exists.
- "replaced-later": the figure comes from an earlier version, and a later one exists.

Use the same marks for percentages based on those figures, and in the list of versions not used.

Add tests: 2021-22 is "revised" with the switch on and "replaced-later" with it off. No figure should ever have both marks.

If all the tests and the build pass, commit as "Apply fixes and reader switches" and push. Tell me the test count and commit ID.
```

**For your video:** this is a good example of steering. The code did what the prompt said, all the tests passed, and the label was still wrong. It only showed up by reading the table as a CA would.

Next is `narrate.ts`, which turns this data into the sentences people will read. Send me the commit ID when it's pushed.

Also run `npm run dev` on your laptop and tell me if a page opens. It'll be mostly empty for now, but we need to know it works before we start the design.

## User (2026-12-27 19:45)

The "revised" mark is now split in two, and the change is committed and pushed to `main`.

- **Tests:** 208 passed, none failed. The "todo" placeholder from setup is still there.
- **Commit:** `9e8c445` (full ID `9e8c445c27f42fee6a169d3c8143674f7bbf9965`)
- **Build:** passes.
- **Both year tables:** every figure, percentage and event is the same as before. Only these marks changed:

| Revised switch | 2021-22 figures shown | 2021-22 version not used | 2022-23 change |
|---|---|---|---|
| On | S1171, "revised" | S1166, "replaced-later" | +54.5%, "revised" |
| Off | S1166, "replaced-later" | S1171, "revised" | +58.4%, "replaced-later" |

The tests check that no figure ever has both marks, across every switch combination in `filings.json` and in a made-up file with three versions of one year.

**Two cases that don't occur in `filings.json`**
- **Percentages can carry both marks.** If two years in a row have several versions and their switches are set differently, the change between them rests on one "revised" figure and one "replaced-later" figure. I kept both marks because both are true.
- **Undated versions:** if a year has a dated and an undated version, the undated one is marked "replaced-later", though we can't be sure it came first. This follows the earlier choice that the latest version ignores undated filings.

## Assistant (2026-12-27 19:45)

**[Tool: Bash]** Ran a command

I read `decide.ts` and ran the commit: 208 tests pass and the build works. The numbers side is done.

**Prompt 5: writing the story.** This is the text reviewers will read first, so check it most closely.

```text
Build narrate.ts. It turns the decided data into text using templates, not AI. No UI, and don't use any skills. It may use format.ts. Add a percentage format there: +54.5%, -7.6%, +12,521.8%.

Every piece of text comes with the filing IDs and positions that support it, so the page can link to them. All text must update when a switch is flipped.

STYLE
- Plain English, short sentences, for someone who has never read an MCA form.
- Say what was filed. Never give a cause for a result or an event.
- Never say two things are connected only because they happened close together.
- "filed" is the submission date, so write "loan registered" and "filing dated".
- No exclamation marks, hype or advice.

RETURN
1. Headline, at most two sentences. With all switches on, filings.json must give exactly:
"Tarangini Packaging grew from ₹18.4 lakh in revenue in 2016-17 to ₹11.25 crore in 2024-25, with losses in two years. One year's accounts are missing, and we corrected the unit on another."
With the unit switch off, the second sentence is exactly:
"One year's accounts are missing, and the 2023-24 figures look wrong."
Drop "Private Limited", "Pvt Ltd" or "Limited" from the name in the headline only.
2. Three key numbers with short labels: latest revenue, latest profit, and years with a loss.
3. One entry per year: a short title and one to three sentences covering revenue, profit, the change, and the events in that year. A missing year says no accounts were found, and still lists its events.
4. Unplaced events, with the reason they aren't in a year.
5. One entry per finding: a title, what we found, and what we did. Findings with a switch need text for both positions. For the unit, explain that ₹8.91 crore fits the years on either side. For the loan, mention where the repayment sits in the file, as a hint and not as proof. For the late filing, say it looks late but may not be.
6. A one-sentence chart note about any corrected or doubtful figure.
7. "What these filings can't tell you": at most five points, based only on the findings and the data.
8. Questions to ask the company: at most six, each tied to a finding, most important first.

ALSO HANDLE
Revenue that fell or stayed about the same, no losses, one loss, one year of accounts, no accounts, no company name, several missing years, and several corrected units. Use correct singular and plural forms.

TESTS
- both headlines above, exactly
- every filing ID in the text's sources exists in the file
- headline, year entries and events never contain: COVID, pandemic, because, due to, caused, led to, as a result
- no text contains "undefined", "null" or "NaN", in any switch combination
- all the cases under ALSO HANDLE

If a test fails, fix the code, not the expected text. If you think an expected text is wrong, stop and tell me.

Run the tests and the build. Then print the full story as it would read on the page, first with all switches on, then only the parts that change with all switches off. Tell me any choice you made that I didn't specify. Don't commit until I say so.
```

**Read it yourself before sending it to me.** For each sentence, ask:
1. Which filing proves this?
2. Would a shop owner understand it the first time?
3. Would I say it like this?

Mark at least two or three lines you'd change, and write your own version of each. This is the best place in the project for your voice, and you'll be reading these sentences aloud in the video.

Send me the full text with your changes. Also tell me whether `npm run dev` opens a page on your laptop, because the design stage comes next and you'll need to see it.

## Assistant (2026-12-27 20:03)

The facts are right, and I found no invented causes. Fix the unit check first, since readers can upload their own files. The wording also needs work before you commit.

**One line is misleading:** "The 2024-25 annual return may not be due yet". It's December 2026, so that date passed a year ago. The real point is that this file **ends** before the return was due.

**The rest reads like software:** "Revenue changed by +122.7%" isn't how people talk, and three years have the same title, "Revenue grew".

```text
Don't commit yet. First fix the unit check, then the wording.

1. UNIT CHECK (detect.ts)
Go through the years from first to last. Compare each year with the nearest earlier year, using its corrected value if we corrected it, and the nearest later year as filed. Don't compare with an earlier year that looks wrong and couldn't be corrected. Keep every other rule.
Test your example: ₹5 crore, ₹5 lakh, ₹5.5 crore, ₹5 lakh, ₹6 crore must correct only the two ₹5 lakh years. filings.json must still give the same 12 findings. Commit this separately as "Fix unit check when several years are wrong".

2. WORDING (narrate.ts)
- Write "Revenue rose 122.7% from the year before" or "fell 7.6%", never "changed by +122.7%".
- Replace "Other filings dated in this year:" with "Also filed this year:".
- Join years in a row: "2018-19 to 2021-22, and 2023-24".
- return-not-due title: "The file ends before the 2024-25 annual return was due". What we did: "We don't count it as missing. A newer copy of the records may include it."
- date-format: replace "The standard form here is year first" with "We write every date year first before sorting."
- Year titles must say what stands out. Use the first one that applies:
  a. no accounts: "No accounts found"
  b. looks wrong: "Figures that look wrong"
  c. first year: "The company's first year, with a loss" (or "with a profit"), only if it was incorporated that year. Otherwise "The first accounts in the file"
  d. a loss: "Revenue fell, with a loss" (or "rose")
  e. first profit in the file, after a loss: "The first profit"
  f. a profit after a gap, when the last filed year was a loss: "Profit again, after a year with no accounts"
  g. revenue passes ₹1 crore, ₹10 crore or ₹100 crore for the first time: "Revenue passes ₹1 crore"
  h. otherwise: "Revenue rose 54.5%"
- If we corrected the figure, add "(our reading)" to the title.

For filings.json with all switches on, the titles must be:
2016-17 The company's first year, with a loss
2017-18 The first profit
2018-19 Revenue passes ₹1 crore
2019-20 Revenue fell, with a loss
2020-21 No accounts found
2021-22 Profit again, after a year with no accounts
2022-23 Revenue rose 54.5%
2023-24 Revenue rose 39.7% (our reading)
2024-25 Revenue passes ₹10 crore

Both headlines stay exactly the same. Your other choices are fine. Add tests for all of this.

Run the tests and the build. Show me only the text that changed, with switches on and off. Don't commit narrate.ts until I say so.
```

**Before you paste it, add your own edits.** You didn't mark any lines you'd change, and right now all this wording is Claude's or mine. Pick at least two sentences, write them your way, and add them at the end like this:

```text
My own changes:
- Change "..." to "..." because ...
```

Good ones to try are the 2023-24 "What we did" text and the first question for the company. Read them aloud first. If you wouldn't say it that way in the video, change it.

**Also run this now.** The next stage is design, and you'll need to see the page:

```
npm run dev
```

Open the `localhost` link it prints, and tell me if the page loads or paste the error.

## Assistant (2026-12-27 20:13)

Yes, commit it. The titles now read like a story, and the "after a year with no accounts" wording stays honest. The remaining limit, two wrong years side by side, is fine. We'll list it in the README instead of guessing.

The engine is finished, so you're on schedule. Next is the design, starting with a plan and no code. This is where the **unslop** skill comes in.

```text
Yes. Commit narrate.ts as "Write the story from the filings" and push.

Next is the page design. Plan only: don't write or change any code yet. Use the unslop skill for its direction and planning steps. Don't run its audit, because there's no page to audit yet. Don't generate images or a story video.

WHAT IT IS
One page for CAs, lawyers and business owners in India. A first-time visitor should get the story in 10 seconds and the whole page in a minute, with no instructions. It should feel like a clear, trustworthy document, not a dashboard or a sales page.

ORDER
1. Headline and three key numbers
2. Chart, with the chart note directly below
3. Year by year
4. What we found in the records, with the three switches
5. What these filings can't tell you, and questions to ask the company
6. Try another file

FIXED CHOICES
- Light theme only. Background #F6F8FA, cards #FFFFFF, text #16202E, accent #0B5D66, loss #B3372F, "our reading" #8A5A00 on #FFF4D6.
- IBM Plex Sans through @fontsource, with tabular numbers. Body text at least 16px.
- No gradients, glows, emojis, decorative icons or uppercase labels.
- Colour is never the only sign of a loss, a correction or a missing year.
- Touch targets at least 44px. No sideways scrolling at 360px.
- All text and figures come from the engine, unchanged.

SHOW ME
1. The skill's five direction lines: product, character, world, moments and signature.
2. Two different ideas for the first screen, each drawn as a simple text wireframe at 360px and 1280px. Say which you recommend and why.
3. How the chart works: revenue, losses, the missing year, and the corrected 2023-24 bar with the switch on and off. At 360px, nine years must be readable.
4. How a reader sees where a figure came from: filed value, unit, filing ID and date.
5. Where the switches go, and how someone notices what changed after flipping one, especially on a phone when the chart is off screen.
6. The type sizes and spacing scale.
7. Anything where the skill disagrees with my choices, or where you think I'm wrong.

Then stop and wait for my decision.
```

**Look at point 5 most closely.** The switches sit well below the chart, so on a phone someone could flip one and see nothing happen. It's your main feature, so its answer has to solve that.

**Pick between the two ideas yourself** before you send me the reply. Tell me which one you prefer and what you'd change. The wording so far has no edits of yours in it, so your design choices need to show up clearly in the chat.

I also still need to know if `npm run dev` opens a page on your laptop. You can't judge the design without it, so check it while the plan is being written.

## Assistant (2026-12-27 20:17)

It's a strong plan. I'd answer yes to all five questions and go with **Idea A**, because each year needs that width for its labels.

But there's **one real problem: profit has no chart.** The plan shows it only as words under the revenue bars. The task asks you to "show how revenue and profit changed", so a reader should be able to see profit move, not work it out from nine labels. Its worry about scale is fair, but a separate profit chart with its own labelled scale solves that.

I've split the build in two so you can check each half. This is the top of the page:

```text
I choose Idea A, because [your reason].

Yes to all five questions, with these changes:

1. PROFIT NEEDS ITS OWN CHART. The page must show how profit changed, not only state it. Add "Profit by year" directly below the revenue chart, using the same year order.
- Profits go up from a zero line and losses go down. On a phone, use compact rows with losses to the left of zero and profits to the right.
- Say "Drawn on a different scale from revenue".
- 2020-21 is the same empty gap. Corrected and doubtful years look the same as in the revenue chart.
- Keep the words "Loss" and "Profit" with every value.
2. Show the company name exactly as filed in the small top line. Don't shorten it to "Pvt Ltd". Let it wrap.
3. Collapsed text must stay in the page's HTML, so use details/summary. Add "Open all" and "Close all" for the years. Printing must open everything.
4. When a switch is off, say "1 of 3 figures shown as filed", not "switched off". For the loan, use wording that fits a date.

Build only the top half now: the page header, Headline, key numbers, both charts, the chart note, the year list, and the panel showing where a figure came from. Leave out findings, switches, questions and the file picker. Don't add placeholder text for them.

- Load public/samples/filings.json when the page opens. Show a simple message while it loads, and a clear one if it fails.
- Add the engine additions you listed, with tests. Bar sizes go in a new file, src/engine/chart.ts, and must handle losses, a zero year, one year, 40 years and a missing year.
- Test that the chart data is right with the unit switch on and off, even though there's no switch on the page yet.
- Check that IBM Plex Sans includes the ₹ sign. If it doesn't, tell me before choosing another font.
- Use the unslop skill for spacing, type and detail. My choices win.

Run the tests and the build, then look at the page yourself at 360px, 768px and 1280px, if you have a browser. Fix anything that overflows or is cut off. Tell me what you checked, what you couldn't check, and any choice you made. Don't commit until I say so.
```

**Before you paste it:**
- **Replace `[your reason]`** with your own words. If you prefer Idea B, change that line and say why. Either is fine, but the choice should be yours.
- **Get the page running on your laptop.** Run `npm install`, then `npm run dev`, and open the link it prints. From here on, tests can't tell you if the page looks right.

When it's built, look at it for one minute without scrolling back up. Then send me:
1. Screenshots at laptop and phone size. In Chrome, press `F12`, then `Ctrl + Shift + M`, and set the width to 360.
2. One thing you like and one thing that bothers you.
3. Claude Code's reply.

## User (2026-12-27 20:37)

oh sorry dint read that

## Assistant (2026-12-27 20:37)

No problem, nothing is broken. If you've already pasted the prompt with `[your reason]` still in it, let Claude Code finish, then send this in the same chat:

```text
I left out my reason for choosing Idea A. It's: ...
```

Write that part yourself, in one line. These questions might help:
- Which one was easier to read on a phone?
- Which one looks more like something a CA would trust?
- If you actually prefer B, say so now, before more gets built.

If you haven't pasted it yet, just replace `[your reason]` first.

There are two other things you may have missed:

**1. Run the page on your laptop.** In the VS Code terminal, inside your project:

```
npm install
npm run dev
```

Open the `localhost` link it prints. If you get an error, paste it here.

**2. Give your own opinion at each step.** You don't need to write much. When Claude Code replies, tell me one thing you like and one thing you'd change before I answer. AI steering is worth 35 points, and reviewers will look for your decisions in these chats, not only mine.

So where are you now: have you pasted the prompt, and does the page open?

## User (2026-12-27 20:45)

Thanks, that fills in the reason that was left blank. The page is already built as Idea A, so nothing needs to change, and I haven't committed anything.

One detail in case you reuse that sentence: the charts aren't laid out the same on a phone. Phones and tablets get one row per year, and screens from 1024px show the years side by side. The order, figures and notes are the same on both. A more exact version would be: "each year gets enough room for its numbers and notes, and a phone shows the same information without anything getting cramped."

I can add that reason to `DECISIONS.md` in the same commit.

Should I do these three things: list filings dated outside the accounts years under "Not placed in a year" with the wording I suggested, add your reason for Idea A to `DECISIONS.md`, then commit everything as "Build the top half of the page" and push to `main`?

## Assistant (2026-12-27 20:45)

Say yes to all three. Nothing from the filings should disappear just because its date falls outside the accounts years. Committing now is also safe, because we can still change the design afterwards.

One condition: your reason should stay in **your words** in `DECISIONS.md`. Claude Code is right that the phone layout is different, so correct that fact, but don't use its polished sentence.

```text
Yes to all three. For DECISIONS.md, use my own words, not your rewritten version: "[your reason, with the phone detail corrected]". Don't polish it.

Then commit as "Build the top half of the page", push, and give me the commit ID and test count.
```

Once it's pushed, I can pull the code and check the page myself at phone and laptop size.

**While that runs, open the page on your laptop** with `npm run dev` and read it once like a business owner would. Then send me:
1. The commit ID
2. One thing you like
3. One thing that bothers you, even if it's small
4. Claude Code's earlier reply about the build, especially what it **couldn't** check. I only have this follow-up, so I haven't seen that part.

Send your two opinions before I give you mine, so your view isn't just a reaction to what I say. After that, I'll write the prompt for the bottom half, with the findings and switches.

## User (2026-12-27 20:48)

Both changes are committed and pushed to `main` as `227c361`. All 321 tests and the build pass, and the charts are unchanged.

- **`DECISIONS.md`:** your entry now reads: "I chose Idea A because each year gets enough room for its numbers and notes, so nothing gets squeezed. The year list uses rows, and the charts use columns on a laptop. On a phone the charts become compact rows, and you still just scroll down year by year." I took out "its own row", because it's not true of the charts on a laptop.
- **"Todo" test:** I deleted the whole file, `tests/engine.test.ts`, because the todo was the only thing in it.

## Assistant (2026-12-27 20:49)

I'll pull it and look at the page at phone and laptop size.

**[Tool: Bash]** Command failed

**[Tool Error: Bash]**

**[Tool: Bash]** Ran a command

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

**[Tool: Bash]** Ran a command

**[Tool: SendUserFile]** Shared files

It works, and it looks like something FileSure could publish. I ran it at 360, 768 and 1280px and found no sideways scrolling, console errors or small tap targets. All 321 tests pass, and I've sent you the screenshots.

**The main gap is in the year list.** The closed rows only show money. The shares raised, the loan and the director change are hidden until someone taps. FileSure asked for "what happened to the company, year by year", and someone reading for a minute would miss all of it. The laptop layout has plenty of empty space on the right for this.

This prompt fixes that, then builds the findings and switches:

```text
The top half is good. Do these two parts in order.

PART 1: SHOW EVENTS IN THE CLOSED YEAR ROWS
A closed row shows only revenue and profit, so a quick reader misses the shares raised, the loan and the director change.
- Show each year's events in the closed row in a few words, such as "15,000 shares allotted, raising ₹45 lakh" or "Arvind Rao left and Farah Khan joined as directors". Only join director names like that if the filings have the same date.
- On a laptop, use the empty space on the right. On a phone, put them under the figures.
- 2020-21 must show its director changes next to "No accounts found".
- If a year has more than two events, show two and "and 3 more".
- The short text comes from the engine, with tests. Keep the full sentences inside.
Commit this separately as "Show events in the year list".

PART 2: FINDINGS, SWITCHES, LIMITS AND QUESTIONS
Findings
- Start with a count from the data: "We found 12 things in these records", then how many are in each group.
- Under the key numbers at the top, add a link to this section: "See the 12 things we found in these records".
- Group names, in this order: "Where we made a judgement", "What we couldn't fix", "What we fixed", "Good to know".
- Judgement findings are open. The rest are titles that open on tap, using details/summary.
- Each shows what we found, what we did, and its sources.

Switches
- Put each switch inside its finding as two labelled choices, built as radio buttons with a proper group name. Use labelSwitch for the text.
- Flipping one updates the headline, key numbers, charts, note, years, findings, limits and questions straight away. Open rows stay open, and the page doesn't jump.
- Add "Reset to our reading", shown only when something has changed.
- When anything is shown as filed, say so beside the revenue chart, with a link to the switches.

Change bar
- After a flip, show describeChange in a bar at the bottom, announced to screen readers without moving focus.
- It has "See the chart", "Undo" and "Close". If the change isn't in a chart, such as the loan, the first button goes to that year or to "Not placed in a year" instead.
- After jumping, outline what changed for two seconds and offer "Back to the switch". Move keyboard focus with the jump. Respect reduced motion.
- The bar must never cover the last content on the page.

Limits and questions
- Two sections: "What these filings can't tell you" and "Questions to ask the company".
- Add a "Copy questions" button that copies them as plain text and says whether it worked.

Don't build the file picker yet. Use the unslop skill for the styling. My choices win.

Test all 8 switch combinations in the engine. Then in a browser, at 360px and 1280px, flip every switch, use undo and reset, and do it all once with only the keyboard. Tell me what you checked, what you couldn't, and any choice you made. Commit Part 1, but don't commit Part 2 until I say so.
```

**Before you paste it,** add one line at the top in your own words: something you like about the page, or something that bothers you. Use the screenshots or your own laptop. If the bar colours, the headline size or a title feels off to you, say it there and ask Claude Code to change it.

**When it's done,** try the 2023-24 switch yourself. Flip it, press "See the chart", then "Undo". If you get lost at any point, a reviewer will too, so tell me where.

## User (2026-12-27 20:52)

The screen must be responsive across all devices

## Assistant (2026-12-27 20:52)

You're right to ask for that, and I've only checked three widths so far. I'll test the current page across more devices.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

The page already adapts well. I tested it at 13 sizes, from a 320px phone to a 2560px screen, including phones held sideways. Nothing scrolls sideways, and every tap target is big enough. Phones and tablets get rows, while laptops get columns.

I found **one problem**: on a 768px tablet with the text size doubled, the year list runs off the right edge. People with weak eyesight use that setting, so it's worth fixing.

The findings, switches and bottom bar still have to be built, so make this a permanent rule. **If you haven't sent the last prompt yet**, add this at the end. **If you have**, send it as the next message in the same chat:

```text
The page must be responsive on every device. Add this to CLAUDE.md as rule 14:

14. The page must work at every width from 320px to 2560px, on phones held upright and sideways, and with text at 200%. No sideways scrolling, nothing cut off or overlapping, and nothing that works only on hover.

Fix this first: at 768px with 200% text, the year list runs off the right edge. Let the figures and titles wrap, or use the phone layout when there isn't enough room.

Then check everything you build at these sizes:
- 320x568, 360x740, 390x844 and 430x932
- 740x360 and 932x430, which are phones held sideways
- 768x1024, 1023x768 and 1024x768
- 1366x768, 1920x1080 and 2560x1440
- 320, 360, 768, 1024 and 1366 wide with text at 200%

Pay attention to:
- The change bar: on a phone held sideways it must stay small and never cover the switch or the changed figure. Leave room for the iPhone home bar.
- Switch choices: put them one above the other when they don't fit side by side.
- Long finding text and filing IDs must wrap.

Tell me the result for each size, and what you couldn't check.
```

**Also check it on your own phone**, because my tests use Chrome pretending to be other devices, not real ones. With your phone and laptop on the same Wi-Fi, run:

```
npm run dev -- --host
```

Open the **Network** link it prints on your phone. If Windows asks about the firewall, allow private networks only.

This also makes a good moment for the video: open the page on your phone and show that it's the same story.

## User (2026-12-27 21:03)

Part 1 is committed as `770b61a`. Part 2 is built and **not committed**. All 337 tests and the build pass.

I also **pushed** Part 1 to `main`, although you only asked me to commit it. I followed the pattern of earlier steps, but I should have asked first.

## Part 1
Closed rows now show the year's events: on the right on a laptop, and under the figures on a phone. 2020-21 shows "Arvind Rao left and Farah Khan joined as directors" next to "No accounts found".

## What I checked for Part 2
- **Engine:** in all 8 switch combinations, the headline, charts, note, years, findings and questions agree with each other.
- **Browser (Edge, 360px and 1280px):**
  - I clicked through all 8 combinations. The text on the page matched the engine's exactly each time.
  - The switch you click stays in place, and open rows stay open.
  - "See the chart", "Back to the switch", "Undo", "Reset to our reading" and "Close" all work.
  - The bar never covers the last content.
  - "Copy questions" works, and says so when copying is blocked.
- **Keyboard only:** I did all of that once at each width. The bar is two Tab presses from the switch, and focus was never hidden behind it.
- **Also:** 200% text, print layout, reduced motion and the awkward files from last time.

## What I couldn't check
- A real screen reader. The change message is in a live region, but I haven't heard it read out.
- Real phones, Safari and Firefox.
- Page breaks on paper.

## Choices I made
**Wording**
- **Change bar:** it now says "(our reading)" or "(looks wrong)" after those figures, because rule 12 needs corrected figures marked everywhere. On a phone, the unit message takes four lines.
- **Closed rows:** they leave out the lender and the first directors, which are inside the row. With three or more names on one side, it says "3 people left as directors".
- **"and 3 more"** counts filings.

**Behaviour**
- **After Undo:** the bar stays and shows the reverse change, so pressing "Undo" again redoes it.
- **Reset** can be undone too.
- **Outline:** a unit or version change outlines the year in both charts, but the button goes to revenue first.
- **Loan switched back on:** the button says: See "Not placed in a year".
- **Copied questions** are a numbered list, without the company name or sources.

**unslop conflicts:** none beyond those in the plan, and your choices won.

Should I commit Part 2 as "Add findings, switches and questions" and push it to `main`?

Havent passed the prompt about the sizes

## Assistant (2026-12-27 21:03)

No problem, the timing works out well. Now you can check the switches and the bottom bar at every size too. Pushing Part 1 without asking did no harm.

Commit Part 2 first, so there's a safe point to go back to. This one prompt does both, so use it instead of the earlier sizes prompt:

```text
Yes, commit Part 2 as "Add findings, switches and questions" and push it. Pushing Part 1 was fine.

Then make the page responsive on every device. Add this to CLAUDE.md as rule 14:

14. The page must work at every width from 320px to 2560px, on phones held upright and sideways, and with text at 200%. No sideways scrolling, nothing cut off or overlapping, and nothing that works only on hover.

Fix these first:
- At 768px with 200% text, the year list runs off the right edge. Let the figures and titles wrap, or use the phone layout when there isn't enough room.
- After "Undo", the button in the bar must say "Redo", because that's what it now does.
- On a phone the unit message takes four lines. Make the bar as short as you can without dropping the "(our reading)" or "(looks wrong)" mark.

Then check the whole page, including the switches and the change bar, at these sizes:
- 320x568, 360x740, 390x844 and 430x932
- 740x360 and 932x430, which are phones held sideways
- 768x1024, 1023x768 and 1024x768
- 1366x768, 1920x1080 and 2560x1440
- 320, 360, 768, 1024 and 1366 wide with text at 200%

At each size:
- No sideways scrolling, and nothing cut off or overlapping.
- The bar doesn't cover the switch being used or the changed figure after "See the chart". Leave room for the iPhone home bar.
- Switch choices go one above the other when they don't fit side by side.
- Long finding text, names and filing IDs wrap.

Fix what you find. Run the tests and the build. Show me a table with the result for each size, and what you couldn't check. Don't commit or push the responsive changes until I say so.
```

Once Part 2 is pushed, tell me and I'll check the switches myself while Claude Code works on the sizes.

**Now try it yourself.** This is the feature you'll show in the video:
1. Run `npm run dev` and open the page.
2. Find the 2023-24 switch **without** using my directions. Was it easy to find?
3. Choose "As filed: lakh". Did you notice what changed?
4. Press "See the chart", then "Back to the switch", then "Undo".

Tell me the first place you hesitated. You're the closest thing we have to a first-time visitor, because Claude Code and I both know where everything is.

## User (2026-12-27 21:21)

The page now passes at every size you listed. All 338 tests and the build pass, and **none of the responsive changes are committed**. Part 2 is committed and pushed as `097859d`.

## The three fixes
- **Year list at 768px with 200% text:** each part of the page now chooses its layout from the room it has for its text. Here that means the phone layout.
- **Redo:** after "Undo", the button says "Redo", then "Undo" again.
- **Shorter bar:** the unit message is now "2023-24 revenue is now ₹8.91 lakh (looks wrong). Profit changed too." That's two lines on a 360px phone instead of four. I dropped the old figures and the new profit; "See the chart" shows the new ones.

## Results
I checked each size twice in Edge: with your file, and with very long names and a 90-character filing ID. "Pass" covers everything on your list, plus 44px touch targets.

| Size | Normal text | Bar height | 200% text | Bar height at 200% |
|---|---|---|---|---|
| 320x568 | Pass | 130px | Pass | 341px |
| 360x740 | Pass | 130px | Pass | 346px |
| 390x844 | Pass | 130px | Not asked for | – |
| 430x932 | Pass | 130px | Not asked for | – |
| 740x360 (sideways) | Pass | 74px | Not asked for | – |
| 932x430 (sideways) | Pass | 70px | Not asked for | – |
| 768x1024 | Pass | 74px | Pass | 188px |
| 1023x768 | Pass | 70px | Not asked for | – |
| 1024x768 | Pass | 70px | Pass | 188px |
| 1366x768 | Pass | 70px | Pass | 122px |
| 1920x1080 | Pass | 70px | Not asked for | – |
| 2560x1440 | Pass | 70px | Not asked for | – |

At 320x568 with 200% text, the bar takes 60% of the screen. The switch or changed figure still fits above it, but it's tight.

## Other problems I found and fixed
- With 200% text on a phone, "See 2019-20" left the changed loan text behind the bar.
- A "?" could drop onto a line of its own.
- The four group counts sat three and one on wide screens. They're now two and two.

I also made room for the iPhone notch and home bar. In a simulated iPhone, the buttons stayed clear of both, upright and sideways. Hover only changes colours and underlines, so nothing depends on it.

## What I couldn't check
- Real phones and tablets, including a real iPhone home bar and Safari's moving toolbar.
- Safari and Firefox. Browsers from before 2023 would show the phone layout.
- A real screen reader, and page breaks on paper.

## Choices I made
- **Moving the page:** if the bar would cover the switch you just used, the page scrolls just enough to show it. Otherwise it stays still.
- **Very wide screens:** the content stays 1,120px wide and centred, so lines don't get too long to read.
- **Rule 14** is in `CLAUDE.md` in your exact words, and is also uncommitted.

Should I commit all of this, including rule 14, as "Make the page work at every size" and push it to `main`?

## Assistant (2026-12-27 21:21)

I'll try the pushed switches myself before you approve this.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

Yes, commit it. I tested the pushed version by choosing "As filed: lakh". The headline changed, the bar collapsed, and "See the chart" jumped to the right year at both phone and laptop size. The main feature works.

A first-time visitor could still miss it, though:
- **Nothing says you can disagree.** The choices look like settings, with no hint that they change the whole page.
- **The chart note is a dead end.** It says "our correction" but doesn't link to the place where you can undo it.
- **The best example comes second.** The 2023-24 unit should be above the 2021-22 versions.
- **On a phone, "Copy questions" sits slightly to the right** of everything else.

This prompt fixes those, then builds the last part of the page:

```text
Yes, commit that as "Make the page work at every size" and push it.

PART 1: MAKE THE CHOICES EASY TO FIND
1. Under "Where we made a judgement", add: "You can disagree with us. Pick another option and the whole page updates."
2. After the chart note, add a link to that finding: "See why, or change it".
3. Order the judgement findings the same way as the switches, so the 2023-24 unit comes first.
4. On a laptop, use the empty right side of each judgement card for the choices.
5. Change "1 of 3 figures shown as filed" to "1 of 3 choices set to as filed". Use that wording for the loan date too.
6. On a phone, line up "Copy questions" with the left edge.
Commit and push as "Make the choices easier to find".

PART 2: TRY ANOTHER FILE
Build FilePicker and finish Message.
- At the end of the page, let readers choose a .json file or drop one in. Add sample buttons: Original, Empty, Broken, Very long. Add a small "Try another file" link in the page header.
- Near the button, say: "Your file stays in your browser. Nothing is uploaded."
- Add public/samples/empty.json (an empty filings list), broken.json (invalid JSON) and very-long.json (a made-up company, 40 years, 500+ filings, very long names, under 2 MB, with a note saying it's made up).
- Check the file size before reading the file.
- If a file can't be used, say what's wrong and what to do next, and offer "Go back to the original". Never leave a blank page.
- If some records were skipped, still show the story and say near the top how many couldn't be read, with a link to those findings.
- A file with no accounts still shows its events and findings, with no empty charts.
- With 40 years, the year list starts with the latest 10 and a "Show all 40 years" button. Printing shows them all.
- After a new file loads, reset the choices, move focus to the headline and announce it.
- Choosing the same file twice must work.

SECURITY
- Add vercel.json with a strict Content-Security-Policy that allows only this site's own files, plus X-Content-Type-Options: nosniff, Referrer-Policy: no-referrer and frame-ancestors 'none'. Check that the page and switches still work with it on.
- Test a company name and a director name containing <img src=x onerror=alert(1)>. They must appear as plain text.

Check all four samples at every size in rule 14. Run the tests and the build. Tell me what you checked, what you couldn't, and any choice you made. Don't commit Part 2 until I say so.
```

**While that runs, put the page online.** It's better to find hosting problems tonight than on Tuesday:
1. Go to vercel.com and sign up with GitHub.
2. Choose **Add New > Project** and import `between-the-filings`.
3. It should detect **Vite**. Leave the settings as they are and press **Deploy**.
4. Open the link in an incognito window and on your phone.

After that, every push to `main` updates the live page.

Send me the live link and Claude Code's reply. I'd still like to know where **you** hesitated on the page, because that's your own finding and it belongs in the video.

## User (2026-12-27 22:23)

"Try another file" and the security headers are built, and **Part 2 is not committed**. All 350 tests and the build pass. Part 1 is committed and pushed as `62d19f5`.

## Every size in rule 14
All four samples passed at all 12 sizes, and at 320, 360, 768, 1024 and 1366px wide with 200% text. A version of the original with very long names passed too.

| Sample | What the page shows | Sizes |
|---|---|---|
| Original | The full story, unchanged | Pass |
| Empty | What's wrong, what to do next, "Go back to the original" | Pass |
| Broken | The same, for invalid JSON | Pass |
| Very long | 517 filings over 40 years, latest 10 years first | Pass |

## What else I checked (in Edge)
- **Loading files:** I checked choosing, dropping and picking the same file twice. A new file resets the choices, moves focus to the headline and is announced.
- **Bad files:** files over 2 MB, empty, not JSON or with no usable records all get a message and a next step.
- **Partly readable files:** the skipped-records count links to those findings. A file with no accounts shows its events and findings, with no charts.
- **40 years:** the button shows them all, and so does printing.
- **Security:** the page and switches work with the policy on. `<img src=x onerror=alert(1)>` appears as plain text in both names, and scripts I tried to inject were blocked. Opening your own file sends nothing.

The file picker test timed out once, then ran to the end when repeated. Its two remaining warnings were false alarms: Kaspersky on this computer adding its own requests, and Edge's error page. A separate run without Kaspersky was clean.

## What I couldn't check
- The headers on Vercel itself. I used a local server with the same `vercel.json` values.
- Real phones, Safari, Firefox, a real screen reader, and page breaks on paper.

## Choices I made
- **Long lists** stop at 200 items and say how many more there are.
- **If the original can't load,** the button says "Try again".
- **Dropping two files** asks for one at a time. A drop beside the box is ignored.
- **If the page itself fails,** a message appears instead of a blank page.
- **Browser tab icon:** it's now its own file, so the policy can stay strict.
- **`narrate.ts`:** I fixed one clumsy sentence. "Record 2 is record 2 in the file" now reads "This is record 2 in the file."

## Worth knowing
- Files built to be difficult, such as a million junk records, took between 2 and 13 seconds to open. The page recovered each time.
- `README.md` still says the page isn't built yet. I can update it next.

Should I commit Part 2 as "Let readers try another file" and push it to `main`?

## Assistant (2026-12-27 22:23)

Yes, commit it. With that, every part of the page is built.

```text
Yes, commit Part 2 as "Let readers try another file" and push it. Give me the commit ID and test count. Stop there. Don't update the README yet.
```

The junk file with a million records isn't a concern. Someone would have to build it on purpose, and it would only slow down their own browser.

**Two things to do tonight. Both could stop your project from being reviewed.**

**1. Put it online**

If you haven't done this yet: go to vercel.com, sign up with GitHub, import `between-the-filings` and press **Deploy**. Then check three things:
- The link opens in an incognito window without signing in.
- It works on your phone, including one of the choices.
- "Broken" and "Very long" both load. This also tests the security settings on the real site, which Claude Code couldn't do.

**2. Test your chat exports**

`ai-chats/` is still empty, and FileSure won't review the project without the chats. Do a trial export of both now:
- **This chat:** use a chat-export extension, as FileSure suggests. Check what the extension can access before you install it, because it can read your chats.
- **Claude Code:** type `/export` in the chat you've been using. If that isn't available in VS Code, tell me what you see.

Open each file and check that **your messages are there in full**. Look closely at this chat. Some of your longer pastes were turned into attached files, so the export may show only a file name instead of the text. If that happens, tell me and we'll sort it out tomorrow.

Don't commit the exports yet, because both chats are still going. You'll do the final export on Tuesday morning.

Send me the live link and tell me what the two exports look like. Tomorrow starts with a strict review in a new Claude Code chat, followed by the README and your `DECISIONS.md` answers.

## User (2026-12-27 22:24)

Part 2 is committed and pushed to `main`.

- **Commit:** `f3c9afc` (full ID `f3c9afc0bd3505472daf05a53c9f2d4229a86c6a`)
- **Tests:** 350 passed, none failed.

I didn't touch the README.

## Assistant (2026-12-27 22:25)

I'll check this final piece, including the sample files and the security test.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

The page is complete, and you're about half a day ahead of the plan. I pulled this commit and tested it at phone and laptop size:

| Test | Result |
|---|---|
| All tests and the build | 350 pass, build works |
| Empty and Broken samples | Clear message, next step and a way back |
| Very long sample | Loads and wraps, no sideways scrolling |
| Company and director names containing `<img src=x onerror=alert(1)>` | Shown as plain text, nothing ran |
| A file with one bad record | Story still shows, and says 1 record couldn't be read |

So the code is safe on GitHub, and there's no new Claude Code prompt tonight. Three things are left, and only you can do them:

**1. Deploy it.** Import `between-the-filings` at vercel.com, then send me the live link. Without one, you can't submit.

**2. Test the two chat exports**, this chat and Claude Code. Check that your own messages show in full, especially the long ones that became attachments.

**3. Use the page for two minutes** on your laptop or phone, and write down:
- where you hesitated
- one thing you'd change
- which of the 12 findings you'd find hardest to explain out loud

The third one matters most. You've passed Claude Code's replies along quickly and approved nearly everything, so the chats don't show much of your own judgement yet. FileSure scores that highest, at 35 points, and will ask you to explain and change this page live. One real change that comes from you, with your reason, is worth more than anything else I could add tonight.

**Tomorrow:**
- **Morning:** a strict review in a new Claude Code chat, then fixes
- **Afternoon:** the README, and `DECISIONS.md` from your own answers
- **Evening:** practise explaining S1239 from the file to the screen, without notes

That leaves Tuesday for the final exports, the video and submitting by 6 pm.

Send me the live link and your three notes when you have them.

## User (2026-12-28 08:44)

Can you help me getting this deployed on vercel

## Assistant (2026-12-28 08:44)

Yes. It takes about five minutes, and you'll do the sign-in yourself.

**1. Sign up**
Go to **vercel.com/signup**, choose the free **Hobby** plan for personal projects, then **Continue with GitHub**.

**2. Give it access to your repo**
Click **Add New > Project**. If `between-the-filings` isn't listed, click the option to install or adjust the GitHub app. Choose **Only select repositories** and pick just this one. Vercel doesn't need to see your other repos.

**3. Import it**
Click **Import** next to `between-the-filings` and check these settings:

| Setting | Should be |
|---|---|
| Project name | `between-the-filings` (this becomes your link, if it's free) |
| Framework | Vite |
| Root directory | `./` |
| Build command | `npm run build` or the Vite default |
| Output directory | `dist` |
| Environment variables | none |

Vercel should fill these in for you. Click **Deploy** and wait a minute or two.

**4. Copy the right link**
Open the project's page and copy the link under **Domains**, which looks like `between-the-filings.vercel.app`. Don't use the long one with random letters in it. That belongs to a single deployment and may ask people to sign in.

**5. Check it in an incognito window**
- The page opens without signing in.
- The ₹ signs and fonts look right.
- Choose "As filed: lakh" and check that the chart changes.
- "Broken" and "Very long" both load.
- It also works on your phone, using mobile data instead of Wi-Fi.

If the page is blank, press `F12`, open **Console** and send me the red text. If the build fails, send me the last 20 lines of the build log.

From now on, every push to `main` updates the live page automatically.

Send me the link when it's up. If any screen looks different from this, tell me what you see or send a screenshot.

## User (2026-12-28 08:48)

by the way have u used typescript or react js?

## Assistant (2026-12-28 08:48)

**Both.** They do different jobs, so it isn't one or the other:

- **TypeScript** is the language. It's JavaScript with types, so it catches mistakes early, such as using text where a number should be.
- **React** is the library that builds the page and updates it when something changes.

In your project:

| Part | Uses | File type |
|---|---|---|
| `src/engine/` (reads the data, finds problems, writes the story) | TypeScript only | `.ts` |
| `src/components/` and `App.tsx` (what you see on screen) | React, written in TypeScript | `.tsx` |

The build tool is **Vite**, and the tests use **Vitest**.

**Why this setup?** This is likely to come up in the interview:
- **React** suits the choices. When someone picks "As filed", the headline, charts and years all update from the same data, with no separate code to change each one.
- **TypeScript** helps because the data is messy. A missing profit or an unknown unit has to be handled, or the build complains.
- **Keeping React out of the engine** means the numbers can be tested without opening the page.

You could say it simply like this: "The engine is plain TypeScript that works out the facts, and React only shows them." Put it in your own words, though, so it sounds like you.

How is the Vercel deployment going? If you're stuck on a screen, tell me what it says.

## User (2026-12-28 08:49)

am i doing it right

## Assistant (2026-12-28 08:49)

Not quite, so **don't click Create**. This is Vercel's **clone** screen. It would make a second, private copy of your repo and deploy that one, so your future pushes to the real repo wouldn't update the live page.

You need the **import** screen instead:

1. Go to **vercel.com/new**.
2. Look for **Import Git Repository**. Don't paste your repo's link into the URL box, because that can bring you back to this clone screen.
3. Click **Continue with GitHub**, or **Install** if it asks for the GitHub app.
4. In the GitHub window, choose **Only select repositories**, pick `between-the-filings`, and click **Install** or **Save**.
5. Back in Vercel, `between-the-filings` should now be in the list. Click **Import** next to it.

You'll know you're on the right screen when it shows **Framework Preset: Vite** and a **Deploy** button. There should be no "Private Repository Name" box.

**Also, your Vercel team is called "FileSure".** I'd rename it to your own name, because it could look like an official FileSure account. You can do that in the team's **Settings > General**, and it's easiest to do before you deploy. Hobby is the right plan.

Send me a screenshot of the next screen if you're not sure about it.

## User (2026-12-28 09:02)

https://between-the-filings.vercel.app

## Assistant (2026-12-28 09:02)

I'll open the live page and test it.

**[Tool: mcp__remote-browser__browser_batch]** Cloud browser: Batch

**[Tool: Bash]** Ran a command

**[Tool: mcp__remote-browser__browser_navigate]** Cloud browser: Navigate

**[Tool: mcp__remote-browser__browser_take_screenshot]** Cloud browser: Take screenshot

**[Tool: mcp__remote-browser__browser_snapshot]** Cloud browser: Snapshot

It opens without signing in. Now the main switch and the samples on the live site.

**[Tool: mcp__remote-browser__browser_click]** Cloud browser: Click

**[Tool: mcp__remote-browser__browser_snapshot]** Cloud browser: Snapshot

**[Tool: mcp__remote-browser__browser_click]** Cloud browser: Click

**[Tool: mcp__remote-browser__browser_take_screenshot]** Cloud browser: Take screenshot

**[Tool: mcp__remote-browser__browser_click]** Cloud browser: Click

**[Tool: mcp__remote-browser__browser_take_screenshot]** Cloud browser: Take screenshot

It's live and it works. I opened it in a clean cloud browser at laptop size, without signing in:

- The page loads with the right fonts and ₹ signs.
- Choosing "As filed: lakh" updates the headline, chart and years, and the bar appears at the bottom.
- "Very long" and "Broken" both work.

I couldn't read the security headers from here, so the next prompt checks them.

**Next: a strict review.** Start a **new** Claude Code chat for this, because the old one would be marking its own work. This chat also counts, so export it with the others.

```text
You didn't write this project. Review it as a strict reviewer who has to find reasons to reject it. Don't change any files.

It's a take-home project: a page that turns one made-up company's MCA filings into a story a business owner understands in a minute. The readers are CAs, lawyers and business owners. It's judged on functionality, architecture, presentation, design, and finding the problems hidden in the data.
Live page: https://between-the-filings.vercel.app

Read CLAUDE.md first. Then:

1. DATA: before reading src/engine, open public/samples/filings.json and list every problem you find yourself. Then compare your list with the page. What did the page miss, or get wrong?
2. FIGURES: work out every revenue, profit and percentage yourself, and compare them with the live page, with all choices on our reading and then all as filed.
3. WORDING: list any sentence the filings don't prove, and any a shop owner wouldn't understand.
4. FIRST VISIT: open the live page at 360px and 1366px. What is confusing in the first minute? What is too long? Would someone notice they can disagree with a reading?
5. CODE: check every rule in CLAUDE.md. Look for unused code, repeated logic, and files that would be hard to explain or change live in an interview.
6. ACCESSIBILITY: check WCAG 2.2 AA for contrast, keyboard order, focus, labels, headings, and whether the charts make sense to a screen reader.
7. LIVE SITE: check that the security headers in vercel.json are really sent, and look for console errors. Also check the browser tab title and what shows when the link is shared.

Give me a table ordered by severity: what's wrong, where, how to see it, and the fix you suggest. Say what you checked and found fine, and what you couldn't check. Don't pad the list with matters of taste.
```

**While it runs, do your own review.** Open the live link on your phone and write down the first three things you'd change. Then compare your list with Claude Code's.

**You choose what gets fixed.** For each problem it reports, reply with "fix", "skip" or "not a problem", and a few words on why. That's the clearest way to show your own judgement in the chats.

Send me both lists before you ask it to fix anything.

## User (2026-12-28 09:12)

In the meanwhile what i found wrong is :

* Wrong error message for a bad record
* Broken-date record used but also called unreadable
* "Couldn't read" banner missing for unknown unit
* Same ID and date, page guesses which is latest
* "lakhs" vs "lakh"
* "Based on 6 filings" list not sorted by year
* "Y Ltd" shortened to "Y"
* "Profit ₹0" instead of "Break-even"
* Tab title has no company name
* No meta description

## Assistant (2026-12-28 09:12)

These are good finds, and a few only show up if you feed it awkward files. I'll check each one in the code before you fix anything.

**[Tool: Bash]** Ran a command

## Assistant (2026-12-28 09:13)

Both lists are in. My test ran but its output was hidden, so I'll run it again and check the review's biggest claims too.

**[Tool: Bash]** Ran a command

**[Tool: WebSearch]** Searched the web

You found real problems. I reproduced nine of your ten on the current code, and the broken-date one matches how the code is written. **Your list caught four bugs that Claude Code's review missed.** Say that in the video.

## Your list

| Yours | Verdict |
|---|---|
| Wrong error for a bad record | **Fix.** With one bad revenue, it tells people to check the ID and form type |
| Broken date is used but called unreadable | **Fix.** Only the date is unreadable |
| No banner for an unknown unit | **Fix.** The year shows "Can't be read", but nothing at the top says so |
| Same date, guesses the latest | **Fix, your best find.** It calls one "the latest" when both have the same date |
| "lakhs" and "lakh" | Fix, use "lakh" |
| Sources not in year order | Fix |
| "Y Ltd" becomes "Y" | Fix for very short names |
| "Profit ₹0" | Fix, use "Break-even" |
| Tab title, meta description | Fix. The review found these too |

## Claude Code's list

- **Fix now: 1, 2, 4, 5, 6, 9, 10, 11, 13 to 16, 18.** Number 1 is serious: I removed S1266, and the headline said revenue "fell" to ₹8.91 lakh.
- **Number 9:** its memory is right. ICAI's notice confirms the three extra months for 2019-20 AGMs.
- **Number 13:** that was my mistake. S1129 is the record out of place, as I'd said at first.
- **Skip 7 and 8.** The top of the page already tells the story in a minute, and the short first year is explained lower down.
- **Later: 3, 12 and 17** (documents and code clean-up).

Change any of these you disagree with, then send:

```text
I did my own review too. Fix these in two commits. Leave 7 and 8: the top already tells the story in a minute, and the short year is explained below. We'll do 3, 12 and 17 next.

COMMIT 1: "Fix problems with unusual files"
From my review:
- If every record is bad, the message must give the real reason, not always "ID and form type".
- A record with a broken date but good figures: say only its date can't be read.
- Show the notice at the top for any accounts we can't read, including an unknown unit.
- Two versions of a year with the same date: don't call either "latest". Say we can't tell, show the one listed last, and label the choices "Listed first" and "Listed last". If the ID is the same too, say so.
- Profit of zero is "Break-even", not "Profit ₹0".
- If shortening a company name leaves fewer than 3 letters, keep the full name.
From yours:
- 1: if the first or last year is over 20 times away from its only neighbour, add a "can't check this year" finding. Don't correct it, and don't let the headline say revenue grew or fell using that year.
- 13: name the fewest records that explain the wrong order. For filings.json, that's S1129 and S1190.

COMMIT 2: "Make the wording more accurate"
From my review:
- Use "lakh" and "crore" everywhere, never "lakhs" or "crores". Keep the original text only in the source panel.
- List sources in financial year order.
- Put the company name in the tab title, and add a meta description.
From yours:
- 2: show shareholders in the years that have them, and the directors on record.
- 4: say the two loan filings "may be the same loan", and ask the company if there were two.
- 5: add one line at the top saying this explains a company's MCA filings.
- 6: under the headline, link to the corrected unit.
- 9: retitle it "The 2019-20 accounts came after the usual date, in a year with extra time".
- 10, 14, 16 and 18, as you suggested.
- 11: add Open Graph tags and a noscript message.
- 15: the headline's second sentence becomes: "One year's accounts aren't in this file, and we corrected the unit on another."

Add a test for each fix. filings.json must keep the same 12 findings, figures and three choices. Check rule 14's sizes again. Show me every text that changed and any choice you made. Don't commit until I say so.
```

One thing for honesty: that review ran in the same session that built the page, so don't call it independent in the video. **Your** review is the independent one.

Send me the reply when it's done. After this comes the code clean-up, then the README and your decisions.

## Assistant (2026-12-28 09:30)

Yes, commit both. The new wording is more accurate, and the 12 findings and all the figures stayed the same.

**One change first.** When two versions have the same date and one is marked "Revised", the page still says it can't tell which is newer. But the filing itself says so, and my prompt was too strict about that. Only the unmarked case should say "we can't tell".

After that comes the code clean-up. `narrate.ts` is over 1,100 lines, which would be hard to find your way around in a live interview. This prompt covers both:

```text
Make one change to commit 1 first: if two versions of a year have the same date and exactly one is marked "Revised" in its note, treat that one as the latest, and say the filing's note is the reason. Only say we can't tell when no note settles it. Add a test.

Then commit both as you suggested and push. Give me the two commit IDs.

After that, tidy the code in a third commit. This must not change anything a reader sees.

BEFORE YOU START
Save everything the engine returns (story, charts, labels, notices and sources) for all four samples and every combination of choices. Compare it again at the end. It must be identical. Don't commit the saved output.

CHANGES
1. Split narrate.ts into a src/engine/narrate/ folder, one file for each part of the page: headline, years, findings, limits and questions, plus one for shared helpers. Keep an index.ts so the rest of the code still calls the same function.
2. Move the change bar, undo, scrolling and focus logic out of App.tsx into its own hook. App.tsx should mostly show the order of the page.
3. Remove code and fields the page never uses. Share the logic that's repeated.
4. Start each file in src/engine with one plain sentence saying what it does.
5. Update the file list in CLAUDE.md.

Don't rename things without a reason, add libraries, or split files so small that they're harder to follow.

Run all the tests and the build, and do a quick check in the browser at 360px and 1366px: flip each choice, undo, reset, and load each sample. Then show me:
- the new file tree with line counts
- proof that the engine's output didn't change
- for each of these, the one file I'd open: change a sentence in the headline, add a new check, change the bar colour, change how money is shown

Don't commit the tidy-up until I say so.
```

The last list is for you. Those are the kinds of changes they may ask you to make live, so save the answers.

**While it runs,** check your fixes on the live page once the first two commits are pushed:
1. Does the browser tab show the company name?
2. Does the new link under the headline take you to the 2023-24 choice?
3. Open the page on your phone. Does the top still feel quick to read, now that it has an extra line and link?

Send me Claude Code's reply and what you noticed on your phone. After this, only the documents, chat exports and video are left.

## User (2026-12-28 09:57)

Both fix commits are pushed, and the tidy-up is finished but **not committed**.

| Commit | ID | Tests at that point |
|---|---|---|
| Fix problems with unusual files | `dc49083` | 382 passed |
| Make the wording more accurate | `f5c215f` | 401 passed |

If exactly one of two same-date versions is marked "Revised", it now counts as the latest, and the page gives the note as the reason.

## File tree with line counts

```
src/
├── App.tsx               181   (was about 420)
├── format.ts              58
├── main.tsx               12
├── styles.css           1152
├── hooks/
│   ├── useChoices.ts     169   choices, change bar, undo, scrolling, focus
│   ├── useFile.ts         73   opening files
│   └── useOpenToPrint.ts  22
├── components/
│   ├── ChangeBar.tsx      66
│   ├── Chart.tsx          90
│   ├── FilePicker.tsx     86
│   ├── Findings.tsx      147
│   ├── Headline.tsx       76
│   ├── Message.tsx        35
│   ├── Questions.tsx      54
│   ├── Sentences.tsx      29
│   ├── Sources.tsx        45
│   ├── Timeline.tsx      130
│   └── Words.tsx          15
└── engine/
    ├── chart.ts           79
    ├── decide.ts         309
    ├── detect.ts         609   (was 728)
    ├── filings.ts        142   new: shared helpers
    ├── index.ts           46
    ├── labels.ts         260
    ├── normalise.ts      186
    ├── parse.ts          210
    ├── sources.ts        117
    ├── types.ts          492
    └── narrate/                (was one file of 1298)
        ├── index.ts       29
        ├── headline.ts   211
        ├── years.ts      323
        ├── findings.ts   374
        ├── questions.ts  129   questions and limits
        └── shared.ts     192
```

## Proof that nothing changed
- **Engine output:** I compared all four samples, plus one made-up file with unusual cases, in every combination of choices. All 157,612 remaining values are the same, with none changed or added.
- **Not byte-identical:** the output is smaller, because you also asked me to remove fields the page never uses.
- **Page:** I compared the old and new builds in Edge at 360px and 1366px, in 86 page states. These covered every sample, choice combination, undo, redo, reset and print. The HTML, focus and scroll position matched every time.
- **Other checks:** all 401 tests and the build pass, and so does the full switch check, including keyboard only. The file picker check gave only its two known false alarms.

## Fields I removed
You asked for some of these in earlier prompts, so check you're happy to lose them:
- the list of findings without a switch (`noSwitch`)
- finding text for both switch positions (`switchText`); the page still shows the right one
- marks on percentages and sentences; the wording still says when a figure is corrected
- the filed date copied onto each figure; the source panel reads it from the filing
- each switch's type and size, and a few unused facts in the findings

Five tests read these fields. They now check the visible text or the fields that remain, or no longer mention the removed one.

## The one file to open

| To change | Open |
|---|---|
| A sentence in the headline | [headline.ts](src/engine/narrate/headline.ts) |
| Add a new check | [detect.ts](src/engine/detect.ts) |
| The bar colour | [styles.css](src/styles.css) |
| How money is shown | [format.ts](src/format.ts) |

A new check also needs its type in [types.ts](src/engine/types.ts) and its wording in [findings.ts](src/engine/narrate/findings.ts). TypeScript should flag both if you forget.

Rule 13 in `CLAUDE.md` still says `narrate.ts`, which is now a folder. I left it because the rules are your exact words.

Should I commit the tidy-up as "Tidy the code without changing the page" and push it to `main`?

## Assistant (2026-12-28 09:57)

I'll check the two pushed commits while you decide on this one.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

Yes, commit the tidy-up. The removed fields were never shown on the page, so nothing is lost, and `App.tsx` is now short enough to explain.

I also tested the two pushed commits with unusual files, and your fixes work:
- **A bad unit in the last year** no longer gives a false headline. It now says "we can't check the 2023-24 figures".
- **Two versions with the same date** says "We can't tell which is newer".
- **A broken date** says only the date can't be read.
- **A single bad record** gives the real reason.

The code is done, so please **don't add any more features**. Next are the documents. This prompt interviews you, so answer in your own words, even if your English isn't perfect:

```text
Yes. Update rule 13 to say "the text in src/engine/narrate/", then commit the tidy-up as you suggested and push.

Next, the documents. Don't change any code.

1. DECISIONS.md
Ask me these questions one at a time and wait for each answer. Don't suggest answers. If an answer is unclear, ask one follow-up question.
- Why let readers switch between our reading and what was filed?
- Why show 2023-24 as crore when the page opens?
- Why use the revised 2021-22 accounts?
- Why not guess the loan repayment date?
- Why leave 2020-21 blank instead of estimating it?
- Why have no backend, and no AI in the page itself?
- Which design skills did I use, which did I reject, and why?
- What did my own review find that yours missed?
- What did you or the other AI get wrong, and how did I notice?
- What would I do next with more time?

Then write DECISIONS.md with one short section for each: what I chose, what I decided against, and why. Keep my wording. Fix only spelling and grammar. If something I say doesn't match the code or the git history, tell me instead of writing it.

2. README.md
Keep it to about one page:
- what it is, the live link, and one screenshot
- the problems found in the filings and how each is handled, as a table
- how it works, following S1239 from the file to the screen
- how to run it and test it
- where to make common changes, using your "one file to open" table
- known limits, including two wrong years next to each other, no real screen reader test, and link previews without an image
- how AI was used, with a link to ai-chats/
Use plain English and don't oversell it. Every number must be true today.

Show me both files before committing.
```

**Answer without asking me or another AI for the answers.** They're almost the same questions the video needs, so this is your practice for it. If you get stuck on one, that shows you what to read up on tonight.

For the question about what the AI got wrong, you have several real examples in these chats. Pick the one you understand best, not the most impressive.

When both files are ready, send them to me and I'll check the facts against the repo. I won't rewrite your reasons.

## User (2026-12-28 11:35)

Go ahead with the questions

## Assistant (2026-12-28 11:35)

Sure, we can do them here, one at a time. If you meant this for Claude Code, paste the same message there instead and answer in that chat. You only need to do it once.

Write the way you'd say it out loud. Two or three sentences is enough, and don't worry about grammar. I won't suggest answers, but I'll ask a follow-up if something is unclear. At the end, I'll put your answers together, in your words, for you to paste into Claude Code.

**Question 1 of 10**

Your page lets readers switch between "Our reading" and "As filed". **Why did you want that, instead of just fixing the figures and explaining the fix in text?**

## User (2026-12-28 11:47)

honestly some of my fixes are just guesses like 2023-24 is probably crore but only the company would know for sure and a CA wouldnt really trust a number i changed if they cant see the original so i just let them flip between both and the whole page updates so they can see what changes and ensures transaparency

## Assistant (2026-12-28 11:47)

That's clear, and it sounds like you. I'll keep it as it is and fix only the spelling.

**Question 2 of 10**

When the page opens, 2023-24 shows **₹8.91 crore**, even though the filing says lakh. **Why show your corrected figure first, instead of showing what was filed with a warning?**

## User (2026-12-28 11:49)

the years around it are like 6.38 crore and 11.25 crore so if i show 8.91 lakh the chart looks like the company basically crashed that year which probably never happened and most people only look for like a minute so theyd just see the crash and get the wrong idea but its still marked as our reading and anyone can switch it back to what was filed if they want

## Assistant (2026-12-28 11:49)

Good, that covers both the reason and how a reader can check it. Nothing to add.

**Question 3 of 10**

The 2021-22 accounts were filed twice, with different figures. **Why does your page use the second version, and what do you do with the first one?**

## User (2026-12-28 11:55)

the second one was filed later and its literally marked revised so it should be the corrected version thats why i use it but i dont just throw the first one away its still shown in the findings with both sets of numbers and theres a switch so you can view the first version if you want

## Assistant (2026-12-28 11:55)

That matches what the page does, so I'll keep it as it is.

**Question 4 of 10**

The loan repayment is dated June 2019, but the loan was only registered in January 2020. The file has a hint about where the repayment might really belong. **Why didn't you use that hint to work out a date and put it in a year?**

## User (2026-12-28 11:56)

yeah the repayment sits between the 2022 and 2023 filings in the file so maybe it happened around then but thats just where it is in the list not an actual date so if i put it in a year id basically be making up a date so i just call it unclear and leave it out of every year and you can still switch to the filed date if you want

## Assistant (2026-12-28 11:56)

That's right, and the dates match the file: it's listed between filings from December 2022 and October 2023.

**Question 5 of 10**

There are no accounts for 2020-21. You have figures for the years before and after it, so you could have estimated it or drawn a line across the gap. **Why did you leave it blank?**

## User (2026-12-28 12:06)

theres just no data for that year so anything i put there would be made up and on a chart it would look like a real number and people would trust it also 2019-20 was a loss and 2021-22 was a profit so a line across would just guess how it went from one to the other which i cant know so leaving it blank is more honest and the page says no accounts found for that year

## Assistant (2026-12-28 12:06)

That's accurate, and I'll keep it in your words.

**Question 6 of 10**

This one has two parts. Your project has no server or database, and the page doesn't use AI to write the story, even though you built it with AI. **Why no backend, and why no AI in the page itself?**

## User (2026-12-28 12:10)

no backend because the data is tiny so the browser can do everything and when someone uploads a file it never leaves their computer which is better for privacy plus its free to host and less can break and no ai in the page because ai can make up numbers or say something different every time and this is financial data so it has to be exact so the text comes from rules in the code and the same file always gives the same story that you can trace back to a filing

## Assistant (2026-12-28 12:10)

Both parts are clear, and they match how the code works.

**Question 7 of 10**

You looked at four design skill repos before building the page. **Which ones did you use, which did you reject, and why?**

If you don't remember the details, scroll up to that part of this chat first. Then answer in your own words, without copying mine.

## User (2026-12-28 12:15)

we used unslop and emilkowalski rejected the other 2 cause these both alredy cover what they have

## Assistant (2026-12-28 12:15)

Two things need fixing before this goes in, and the first is partly my fault.

**1. "Used" isn't quite right for Emil's repo.** You installed only one skill from it, `break-ui`, not the whole repo. I also never put it in a later prompt, so as far as I can tell it was **installed but never run**. Unslop is the one that guided the design. To be sure, ask Claude Code:

```text
Did you ever use the break-ui skill in this project? Check our chat and answer yes or no, with where. Don't run it now.
```

If the answer is no, just say so. A reviewer can check your chats, and "I installed it but didn't end up needing it" is a perfectly good answer.

**2. Overlap is only part of the reason.** It's true for one of the two you rejected. But when we compared them, each one also had its own problem, and one of those should matter to you as a cybersecurity student.

**Follow-up:** scroll up to the table where the four repos are compared, then tell me:
- What put you off **impeccable**, apart from the overlap?
- What put you off **taste-skill**?

One sentence for each is enough.

## User (2026-12-28 12:16)

we have not yet used the skills on the design yet

## Assistant (2026-12-28 12:16)

Unslop has been used, just not completely. Here's what the chats show:

| Skill | Used so far? |
|---|---|
| **unslop**, planning | **Yes.** Claude Code's design plan used its five direction lines and listed where it disagreed with your choices. My build prompts also told it to use unslop for spacing, type and styling |
| **unslop**, final check | **No.** I told it to skip the audit because there was no page yet, and we never went back to it |
| **break-ui** | **Not that I can see.** You tested empty, broken and very long files, but without the skill |

So don't write "we haven't used the skills on the design". Your own chats would contradict it.

There's time to run both checks now, and it fits this stage because they only report problems. Paste this into Claude Code:

```text
Two checks on the finished page. Report only: don't change any files yet.

1. Run the unslop skill's audit on the live design. My choices in CLAUDE.md and the approved plan still win, so don't report those as problems.
2. Run the break-ui skill on the whole page. Use my sample files and temporary files outside the repo. Don't add its toggle to the page.

First, tell me if you've used either skill earlier in this project, and where.

Then give me one table: the problem, which skill found it, how to see it, how serious it is, and the fix. Leave out anything we've already fixed or decided to skip, and matters of taste.
```

**You decide what gets fixed.** Fix something only if it's broken, confusing or hard to read. The design is already approved, so don't restart it because a skill prefers another style.

Send me the table with **fix** or **skip** next to each item. After that, we'll finish question 7, because you'll be able to say honestly what each skill did. I'll still need one sentence each on why you rejected impeccable and taste-skill.

## User (2026-12-28 12:16)

do i run this prompt now or finish answering all the questions

## Assistant (2026-12-28 12:16)

Run it now. It only reports problems and doesn't change any files, so it can work while you answer the rest here.

If Claude Code is still waiting for your answer to a `DECISIONS.md` question, add this line at the top of the prompt:

```text
Pause the DECISIONS.md questions. I'm answering them in another chat and will paste all my answers here when I'm done.
```

We'll come back to question 7 once you have the report. Let's carry on with the next one.

**Question 8 of 10**

You did your own review of the page and found ten things. Claude Code did one too, and it missed some of yours. **What did you find that it missed, and how did you find it?**

Pick the one or two you understand best. Tell me what you did, what the page showed, and why that was wrong.

## Assistant (2026-12-28 12:38)

Good result: nothing serious, and Claude Code confirmed that unslop was used once and `break-ui` never, until now. **Yes to both**: commit the tidy-up, then fix 1 to 6 and 11.

| Items | My advice | Why |
|---|---|---|
| 1 | Fix | It affects your real file, and people who need high contrast would see no bars |
| 2, 3, 4 | Fix | Hidden directors, a buried headline and broken sentences are real problems |
| 5, 6 | Fix | Small fixes, and number 6 can change a figure wrongly |
| 11 | Fix | Quick, and it shows on your real page |
| 7 to 10 | Skip | Cosmetic, and they need unusual data |

Change anything you disagree with, then paste:

```text
Yes, commit the tidy-up and push it.

Then fix 1 to 6 and 11. Skip 7 to 10: they're cosmetic and need unusual data.

- 1: the bars, the "our reading" outline and the loss bars must all stay visible in high-contrast mode, and still be told apart.
- 3: only shorten the note when it's longer than two lines.
- 6: never change or flag a negative revenue in the unit check. Don't use one as a neighbour either.

Add a test for each fix that can be tested in the engine. filings.json must keep the same text, 12 findings, figures and choices. Check the page again at 360px and 1366px.

Show me what changed. Don't commit these fixes until I say so. After this, don't suggest more fixes unless something is broken.
```

You can finish the questions while that runs. For question 7, I still need one sentence on why you rejected **impeccable** and one on **taste-skill**. The table is further up in this chat.

**Question 8 of 10, again**

**What did your own review find that Claude Code's missed, and how did you find it?** Pick one or two of your ten, and tell me what you did, what the page showed, and why that was wrong.

## User (2026-12-28 12:59)

i tested the live page with a broken date and saw the revenue still showed in the chart but further down the page said the whole record couldnt be read so it was contradicting itself

## Assistant (2026-12-28 12:59)

That's a strong answer: what you did, what you saw and why it was wrong. The fix is live too. The page now says only the date can't be read, and keeps the figures.

**Question 9 of 10**

This is probably the most important one, because the video asks for it too. **What did Claude Code or I get wrong, how did you notice, and what did you do about it?**

Use a different example from question 8. Choose one you could explain without notes, because they may ask follow-up questions about it.

If nothing comes to mind, look back through this chat for places where something was changed or corrected. Mistakes in my prompts count too, not only mistakes in the code.

After this there's one more question, plus the two short reasons for question 7.

## User (2026-12-28 13:14)

so claude codes first plan had no profit chart at all profit was just tiny labels under the revenue bars but the task straight up says show how revenue and profit changed so you should actually see profit move not read nine little labels so we added a separate profit chart with its own scale where losses go below zero so the first year and covid year stand out right away and it says its on a different scale so nobody compares it with the revenue bars

## Assistant (2026-12-28 13:14)

It's a good example, and the facts about the chart are right. Two things need changing, because FileSure will read these chats:

**1. Don't call it the "covid year".** Rule 1 of your project says the page never links a result to COVID, because no filing gives a reason for the loss. If you say it in `DECISIONS.md` or the video, you're breaking your own rule. Call it **2019-20**.

**2. Say who noticed.** You wrote what was wrong, but not how it was spotted. In this chat, you pasted Claude Code's plan and I pointed out the missing profit chart. If you say you noticed it yourself, the chats will show otherwise.

You have two honest options:
- **Keep this example** and say how it really happened. Checking one AI's work with another is a real way of working, and it's how you ran this project.
- **Use one of your own finds** from your list of ten, such as the two filings with the same date or the wrong error message. That shows your own judgement, so it's stronger for the video.

You could also use both: this one here, and your own find in the video.

Which one do you want? If you're keeping this example, add one sentence in your own words about how it was caught.

## User (2026-12-28 13:14)

2

## Assistant (2026-12-28 13:14)

Good choice. **Pick one of your own finds**, but not the broken date, because you've already used that in question 8.

These are the ones that were real mistakes in the code:
- Two filings for the same year with the same date
- The wrong error message when a record is bad
- No notice at the top when a unit is unknown
- "Y Ltd" shortened to "Y"

Choose the one you could explain most easily if someone asked about it, then answer these in your own words:
1. **What did you do** to find it?
2. **What did the page show?**
3. **Why was that wrong** for the person reading it?
4. **What does it do now?**

If you're not sure about the last one, try the same file again on the live page. The fix is already there, and you'll need to show it in the video anyway.

## User (2026-12-28 13:16)

so i tried a file with two accounts for the same year filed on the exact same date but with different revenue and the page just called one the first version and the other the latest like how would it even know theyre the same date so it was basically guessing and showing it like a fact and someone could end up trusting the wrong numbers now it just says we cant tell which is newer so you know its unclear

## Assistant (2026-12-28 13:16)

That's a clear example, and it matches what I saw when I tested the same case. I'll keep it as it is.

One detail to know in case they ask: the page still has to show one of them, so it shows the one **listed last** and lets the reader switch. If one is marked "Revised", it uses that one and says so.

**Question 10 of 10**

**If you had another week, what would you do next, and why that first?** One or two things is enough. Pick something you'd really want to build or fix, not a long wish list.

**And the last part of question 7**, one sentence each:
- Why did you reject **impeccable**, apart from the overlap?
- Why did you reject **taste-skill**?

Once I have these, I'll put all ten answers together, in your words, for you to paste into Claude Code.

## User (2026-12-28 13:25)

honestly id first try it with real mca filings cause its only been tested on this made up file and real data is way messier so thats where itd actually break and then id fix the thing where two wrong years sit next to each other cause right now it checks each year against the ones around it so if both are off it might just miss it

## Assistant (2026-12-28 13:25)

That's an honest answer, and both parts are true. For question 7, your first reason is enough now, because both skills really have been used. So all ten are done.

I only fixed spelling and punctuation, and split up long sentences. The one fact I corrected is in question 7: you used `break-ui`, not the whole of Emil's repo.

**Read it once before you paste it.** If any line doesn't sound like you, change it:

```text
Here are my answers for DECISIONS.md. Don't ask me the questions again. Use my wording and fix only spelling and grammar. If anything doesn't match the code or the git history, tell me instead of writing it. Keep the existing entry about the layout, but explain what "Idea A" was.

1. Why let readers switch between our reading and as filed?
Honestly, some of my fixes are just guesses. 2023-24 is probably in crore, but only the company would know for sure. A CA wouldn't really trust a number I changed if they can't see the original. So I let them flip between both, and the whole page updates so they can see what changes. It keeps things transparent.

2. Why show 2023-24 as crore first?
The years around it are 6.38 crore and 11.25 crore. If I show 8.91 lakh, the chart looks like the company basically crashed that year, which probably never happened. Most people only look for about a minute, so they'd just see the crash and get the wrong idea. It's still marked as our reading, and anyone can switch it back to what was filed.

3. Why use the revised 2021-22 accounts?
The second one was filed later and it's literally marked "Revised", so it should be the corrected version. I don't just throw the first one away. It's still shown in the findings with both sets of numbers, and there's a switch to view the first version.

4. Why not guess the loan repayment date?
The repayment sits between the 2022 and 2023 filings in the file, so maybe it happened around then. But that's just where it is in the list, not an actual date. If I put it in a year, I'd basically be making up a date. So I call it unclear and leave it out of every year, and you can still switch to the filed date.

5. Why leave 2020-21 blank?
There's no data for that year, so anything I put there would be made up. On a chart it would look like a real number and people would trust it. 2019-20 was a loss and 2021-22 was a profit, so a line across would just guess how it went from one to the other, which I can't know. Leaving it blank is more honest, and the page says no accounts were found for that year.

6. Why no backend, and no AI in the page?
No backend because the data is tiny, so the browser can do everything. When someone uploads a file, it never leaves their computer, which is better for privacy. It's also free to host and less can break. No AI in the page because AI can make up numbers or say something different every time, and this is financial data, so it has to be exact. The text comes from rules in the code, and the same file always gives the same story, which you can trace back to a filing.

7. Which design skills did I use and reject?
We used unslop, and break-ui from Emil Kowalski's repo. I rejected the other two, impeccable and taste-skill, because these two already cover what they have.

8. What did my own review find that Claude Code's missed?
I tested the live page with a broken date and saw the revenue still showed in the chart. But further down, the page said the whole record couldn't be read, so it was contradicting itself.

9. What did the AI get wrong, and how did I notice?
I tried a file with two accounts for the same year, filed on the exact same date but with different revenue. The page just called one the first version and the other the latest. How would it even know? They're the same date. It was basically guessing and showing it like a fact, and someone could end up trusting the wrong numbers. Now it says we can't tell which is newer, so you know it's unclear.

10. What would I do next?
First I'd try it with real MCA filings, because it's only been tested on made-up files and real data is way messier. That's where it would actually break. Then I'd fix the case where two wrong years sit next to each other. Right now it checks each year against the ones around it, so if both are off, it might just miss it.

Now write DECISIONS.md, then README.md as I described earlier. Don't change any code. Show me both files before committing.
```

**Did the last set of fixes finish?** You haven't sent me the reply about the high-contrast bars, directors and long notes. If Claude Code is waiting for approval, send me that first, and paste the block above afterwards. Otherwise the fixes and the documents could get mixed into one commit.

Then send me both documents, and I'll check every fact and number against the repo.

## User (2026-12-28 13:26)

dint want to use too many skills

## Assistant (2026-12-28 13:26)

That's a fair reason, and it's true: you kept it to two so they wouldn't give Claude Code conflicting advice. You don't need anything more for question 7.

In the block I just gave you, replace answer 7 with this:

```text
7. Which design skills did I use and reject?
We used unslop, and break-ui from Emil Kowalski's repo. I rejected the other two, impeccable and taste-skill, because these two already cover what they have, and I didn't want to use too many skills.
```

If you've already pasted the block, send this instead:

```text
For question 7, add this to the end of my answer: "and I didn't want to use too many skills."
```

All ten are now finished.

Before you paste the block, **check what Claude Code last said**. If it's waiting for you to approve the high-contrast and director fixes, send me that reply first. If those are already committed, go ahead and paste, then send me `DECISIONS.md` and `README.md` when they're ready.

## Assistant (2026-12-28 13:31)

The documents are close. I'll check the README's facts against the repo before you approve anything.

**[Tool: Bash]** Ran a command

**`DECISIONS.md` is good.** It sounds like you, and only one line needs a small correction. The README's credits and Node versions are right too.

**The README needs more**, because Claude Code couldn't find my earlier instructions. It leaves out:
- **How each problem is handled.** It lists the findings, but not what you did about them, and FileSure asks for that directly.
- **One example followed through the code.** The brief says to "trace one example from input to result".
- **Where to make changes**, which will help you in the live interview.
- **How AI was really used.** It mentions only Claude Code, but you planned and reviewed the project in this chat too.

```text
Commit the seven fixes as "Handle unusual files and high contrast" and push. Then make these changes to the documents:

DECISIONS.md
- My review: change "the page said the whole record couldn't be read" to "the page said part or all of the record couldn't be read". Keep the rest.

README.md
1. Change the title to "Between the filings".
2. Add one laptop screenshot of the top of the page near the start, saved as docs/screenshot.png, with alt text. Keep it under 300 KB.
3. Turn the findings table into: problem, filing IDs, and what the page does about it. One short row for each of the 12 findings.
4. Under "How it works", follow S1239 through the five steps: what the file says, what each step does to it, and what the reader sees with each choice.
5. Add "Where to make changes", using your table of the one file to open, plus the extra files a new check needs.
6. In "How it was made", say I planned the project and reviewed each step in a Claude chat, and built it with Claude Code. Say the chats are in ai-chats/. I'll add them before submitting.
7. Remove the "File format" section, and link to filings.json instead, so it stays about a page long.

Don't change any code. Check every number and filing ID against the project. Show me only the changed parts, and don't commit the documents until I say so.
```

**Test the page on your own phone now.** The README says it hasn't been tested on a real phone, and that takes you two minutes to change:
1. Open https://between-the-filings.vercel.app on your phone.
2. Change the 2023-24 choice, then press "See the chart" and "Undo".
3. Turn the phone sideways.
4. Load the "Very long" sample.

Tell me the phone, the browser, and anything that looked wrong. If it all works, the README can say so truthfully.

After this, only the chat exports, the video and the submission are left.

## User (2026-12-28 13:32)

work well on the phone

## Assistant (2026-12-28 13:32)

Good, that's one less limit in the README. To state it truthfully, I need two details: **which phone, and which browser?** For example, "Redmi Note 12, Chrome". Also, did you try all four steps, including turning it sideways and the "Very long" sample?

Once I have that, I'll give you the exact line for the README. It will name only what you tested, because one phone doesn't cover every device.

**Meanwhile, do the export test.** It's the last thing that could stop your project from being reviewed:

1. **Claude Code:** type `/export` in the chat where you built the project, and save the file. If that command isn't there, tell me what you see.
2. **This chat:** use a chat-export extension that saves Markdown. Before you install it, check which sites it can read. It should only need claude.ai.
3. **Open both files and search for these:**
   - `lets understand the goal`, from your first message here
   - `Wrong error message for a bad record`, from your own review
   - `honestly some of my fixes are just guesses`, from your answers

The first two should be in this chat's export. The third should be in both.

Also check one of the long replies you attached as a file, such as Claude Code's review with 18 problems. If the export shows only a file name there, the text is missing. You'd still have it in the Claude Code export, but tell me so we can note it.

Don't add the files to the repo yet, because both chats are still going. For now, just tell me what's missing, if anything.

## Assistant (2026-12-28 13:35)

Yes, commit it. I compared the table and the S1239 example with the filings, and they're right. Keep "Try it", even though the README is nearly two pages, because it's the quickest way for a reviewer to see your main feature.

```text
Yes, commit the documents as "Write the README and decisions" and push. Give me the commit ID. Then stop: no more changes unless I ask.
```

I still need your **phone model and browser** for the README. It currently says the page hasn't been tested on a real phone, and that's no longer true. We'll fix that in the last commit, together with the chats.

**What's left**

| When | What |
|---|---|
| **Today** | Test both chat exports, as in my last message |
| **Today** | Practise the live round: change one thing in your page yourself |
| **Tonight** | Read `DECISIONS.md` and walk through S1239 without notes |
| **Tuesday morning** | Record the video |
| **Tuesday afternoon** | Final exports, last commit, submit by 6 pm |

**Do the practice now,** because it's the one thing you haven't tried yet. In the next round, they'll ask you to change your page while you talk:

1. Run `npm run dev`.
2. Open a **new** Claude Code chat and ask for something small in your own words, such as a different bar colour or a new sentence in the headline.
3. Explain out loud what you're asking for, which file should change and how you'll check it.
4. Check the result, then undo it with `git restore .` so nothing gets committed.

Practise once with a colour and once with some text. For the text change, a test will probably fail. That's the test doing its job, so think about how you'd explain it.

This practice chat is also a conversation about the project, so export it with the others.

Send me the commit ID, your phone details, and anything missing from the exports.

## User (2026-12-29 11:04)

ok today is the submission we have built it give me a checklist and the ai chat is not present inside the folder and also how to share claude code chat ?

## Assistant (2026-12-29 11:05)

I'll check the current repo, FileSure's submission page and how Claude Code exports work, so the checklist is accurate.

**[Tool: Bash]** Ran a command

**[Tool: WebFetch]** Read a page

**[Tool: WebSearch]** Searched the web

**[Tool: mcp__remote-browser__browser_navigate]** Cloud browser: Navigate

The code is ready: the latest commit is live, all 412 tests pass and the build works. Only `ai-chats/` is still empty, and **without the chats and video, they won't review the project**.

## Export the Claude Code chat

You don't need a share link for this one. FileSure only asks for the exported file in your repo.

1. Open the Claude Code chat where you built the project.
2. Type this and press Enter:

```
/export ai-chats/02-claude-code.md
```

Adding a filename saves the chat straight to that file. If that doesn't work in VS Code, look for "Export conversation" under Context in the Claude Code panel.

3. Open the file and search for `I'm building a one-page site`. That's your first prompt. **Check this carefully:** Claude Code said yesterday that it could no longer see your setup prompt, so the export may be missing the start.
4. If you used more than one Claude Code chat, export each one as `03-...`, `04-...`

If the start is missing, don't ask an AI to rewrite it. Tell me, because the full record is also saved on your laptop under `~/.claude/projects/`, and we can get it from there.

## Export this chat

Do this **last**, after your final message here:
1. Save it with a chat-export extension as `ai-chats/01-planning-and-review.md`.
2. Click **Share** at the top of this chat, create the link, and open it in incognito.
3. Check that your messages are complete, and look for your phone number or anything else private in both.

## Checklist for today

**1. Video (by 2 pm)**
- [ ] Screen shared, camera on, 5 to 10 minutes, not reading from a script
- [ ] Use the live page, follow S1239 from file to screen, and explain your decisions
- [ ] Show the same-date bug you found and how it was fixed
- [ ] Upload it as an unlisted YouTube video, or to Drive with "Anyone with the link"

**2. Repo (by 4 pm)**
- [ ] In the README's "Known limits", change the line about real phones to say what you tested: your phone model and browser
- [ ] Put all the chats in `ai-chats/`, then run:

```
git add ai-chats README.md
git status
git commit -m "Add AI chats and phone test"
git push
```

**3. Submit (by 6 pm)**
- [ ] Open the live page, repo, video and chat link in incognito
- [ ] Check on GitHub that the chat files open and show your messages
- [ ] Fill in the **Send your work** tab, and take a screenshot of the confirmation

I couldn't open that tab from here, so check it now in case it asks for something that isn't on this list.

**Start with the Claude Code export**, since that's the one most likely to go wrong. Tell me if your first prompt is in the file.

## User (2026-12-29 11:08)

ok 1st let's consider the design part of the website right now it's just a basic website we need to make it look interactive and make it standout so consider in redesiginig a bit using the skills i gave u

## Assistant (2026-12-29 11:08)

Fair point. The page is clear, but it's plain, and its best feature is hidden far down: **nobody sees the chart change unless they scroll to the choices.** That's what should make it stand out, so let's put it on the first screen.

There's time, with two limits:
- **Work on a separate branch.** Your live page stays as it is, so you always have something ready to submit.
- **Stop at 3 pm.** If the new version isn't clearly better by then, submit the current one. Design is 10 points, but without the chats and video they won't review anything.

I'd keep it to three changes:
1. **The choice moves onto the chart.** Switch 2023-24 between "Our reading" and "As filed" right there, and watch the bar collapse from ₹8.91 crore to ₹8.91 lakh.
2. **The chart becomes the way in.** Select a year, and its story, events and original filing open beside it, with buttons for the previous and next year.
3. **A look of its own.** Right now it could be any report. It should feel like a company's record file with an accountant's notes on it.

Paste this into Claude Code:

```text
The page is clear, but it looks basic and its best feature is hidden far down. I want to redesign the top part so it's interactive and memorable, but still something a CA would trust.

Create a branch called "redesign". Don't touch main. Don't change src/engine, any figure or any existing text.

Use the unslop skill, including its "moments" and "signature" steps. First, make two different static mockups of the first screen, outside the repo, using the real content. Take screenshots of both at 360px and 1366px.

Both must include:
1. The 2023-24 choice right on the revenue chart. Switching it animates the bar between ₹8.91 crore and ₹8.91 lakh, and the headline updates. Show both states.
2. Selecting a year opens a panel beside the chart, or below it on a phone, with that year's story, events and the filing as it was filed. Add previous and next buttons.
3. A look of its own, based on a company's record file with an accountant's notes in the margin. Corrections should look like notes on the original, with the filed value still visible.

The two should differ in layout, type and character, not only in colour. You can suggest changes to my colours and font, but explain why.

Limits: light theme, no gradients, glows, emojis, stock pictures or fake paper textures. Motion must show what changed, never decorate, and must respect reduced motion. Every rule in CLAUDE.md still applies, especially 12 and 14.

For each one, tell me its main idea, what could go wrong, and how long it would take to build. Say which you'd choose. Then stop and wait for me.
```

When the mockups are ready, **choose by looking at them yourself first**. Then send me the screenshots, which one you prefer and one thing you'd change about it. I'll check it for problems and write the build prompt.

Two things to remember:
- Record the video **after** this, so it shows the final page.
- Export the Claude Code chat after this too, because this conversation has to be in it.

## User (2026-12-29 11:19)

Two working mockups are ready, and **I'd build A**. The `redesign` branch exists on your computer only. It has no changes yet, and `main` is untouched.

Everything is in `D:\Projects\filings-mockups`. Open the two HTML files in a browser: the choice, the year buttons and the motion all work. Each has six screenshots: our reading, as filed and another year, at 360px and 1366px.

## unslop direction
- **Character:** exact, plain-spoken, open about doubt.
- **World:** a company's record file, checked by an accountant.
- **Moment (both):** the 2023-24 bar moving between ₹8.91 crore and ₹8.91 lakh.
- **Signature:** in A, one line struck through the filed value, which stays readable. In B, the selected year opens like a file tab.

## The two ideas

| | A: Margin notes | B: Two-column register |
|---|---|---|
| **Files** | `a-margin-notes.html` | `b-two-column-register.html` |
| **Main idea** | A marked-up statement. A note sits above the chart, with a line down to the bar. The year's story sits in the margin. | A register with "As filed" and "Our reading" columns. You choose by picking one of the two figures. |
| **Correction** | ₹8.91 lakh struck through, with ₹8.91 crore above it and a hollow bar | Both figures always side by side |
| **Look** | Your colours on a plain white page. Source Serif for the headline, titles and key numbers, because it reads like a document and sets them apart from the notes. | Pale ledger green and dark green, to feel like an account book. Anek Latin throughout, because it's narrow enough for a two-line headline. |
| **On a phone** | The year's story is below the whole chart, and the page scrolls to it | The story opens under the year you tap |
| **What could go wrong** | A strike could suggest the filing is invalid, not that we read it differently. Two or three doubtful years would need shorter notes. | It looks more like a table, so it's less striking. "As filed" also heads figures we converted, such as S1014, filed in rupees. Red losses on a green page need care. |
| **My time to build** | About 30 to 40 minutes | About 25 to 35 minutes |

The times are rough. They cover the build, tests and every size in rule 14, but not your reviews.

## Why A
It's closest to your brief: the correction looks like a note on the original, and the falling bar is easy to notice. I'd borrow one thing from B: on a phone, open the story under the year you tap.

## Either way
- **Still three choices:** the one on the chart and the one in the findings would be the same choice, always in step.
- **On a phone,** the headline is off screen when you use the chart, so the change bar still has to say what changed.
- **New words:** "Previous year", "Next year" and "As it was filed". All other wording and every figure come from the engine. Your rules keep page text in `src/engine`, which you've told me not to change, so I'd keep these three in the components.
- **Not designed yet:** the profit chart, files with 40 years, and how the year panel and the year list avoid repeating each other.

## What I checked
In Edge, both fit at 320, 360, 740, 768, 1366 and 2560px wide, and at 360 and 1366px with 200% text. Nothing was cut off or overlapping. Text contrast passes, arrow keys work the choice, and with reduced motion the bar changes at once. I haven't tried other files, other browsers or real phones.

Should I build A on the `redesign` branch, with the year's story opening under the tapped year on phones?

I feel A what do u say

## Assistant (2026-12-29 11:19)

I'd go with A too. I'm judging from the description because I haven't seen the screenshots, but the correction as a margin note is exactly your page's idea. B sounds closer to a table, which wouldn't fix the "basic" problem.

**I'd change one thing: don't strike through ₹8.91 lakh.** In accounts and legal documents, a strike means "deleted". You haven't deleted anything, and FileSure's whole business is official records. The filed value should stay clean and labelled "As filed", with your note beside it.

I've also settled the parts Claude Code said weren't designed yet:

```text
Build A on the "redesign" branch, with the year's story opening under the tapped year on phones.

CHANGE THE SIGNATURE
Don't strike through the filed value. A strike means "deleted" in accounts, and we didn't delete anything. Keep ₹8.91 lakh clean and readable, labelled "As filed". Our reading is a note beside it, joined to the bar by the thin line. When the reader picks "As filed", the note stays and says the figure looks wrong.

PARTS YOU HADN'T DESIGNED
- Profit chart: directly below revenue, in the same year columns and style. Selecting a year marks it in both charts, and the choice moves both 2023-24 bars.
- Year panel: title, figures, events and "As it was filed". Open on 2023-24 at the start, because that's our main example. On a phone, start with it closed.
- Year list: keep it lower down as the quick overview. If the panel now does the job of the open rows, tell me before removing anything.
- 40 years: use the row layout from the current page, with the panel opening under the selected row.
- More than one doubtful year: put a full note only on the choice that changes the figures most. The others get a short mark that links to their finding.
- The choice on the chart and the one in the findings are the same choice. After a change made on the chart, show the bar at the bottom only if the headline is off screen.

STYLE
- Carry A's look through the whole page, so the lower half doesn't feel like a different site.
- Source Serif through @fontsource, only for the headline, titles and key numbers. Check that it has the ₹ sign.
- Animate only the bars and what changed, for under half a second. Nothing moves when the page loads.

ENGINE
You may add the three new labels to src/engine/labels.ts. Change nothing else there. All existing text, figures and tests stay the same.

When it's built, run the tests and the build. Check every size in rule 14, all four samples, all 8 choice combinations, keyboard only, high contrast, reduced motion and printing. Update CLAUDE.md where the design rules changed.

Commit and push to "redesign" only, not main. Give me the Vercel preview link, new screenshots at 360px and 1366px, what you couldn't check, and any choice you made.
```

**Before you paste it,** add a first line in your own words saying why you picked A. This is your biggest design decision, so the reason should come from you.

**While it builds** (about 40 minutes), open **Send your work** on FileSure's site and check exactly what it asks for. Then jot down 5 or 6 points for the video, as reminders and not full sentences.

When it's done, open the preview next to your live page and ask yourself one question: **is the new one easier to understand, or only fancier?** Send me the screenshots with your answer, and we'll decide whether to merge it.

## User (2026-12-29 11:22)

I prefer to work after building the entire project

## Assistant (2026-12-29 11:22)

That works. Finish the build first, then we'll do everything else in order. I'll stop giving you side tasks while it's building.

Paste the build prompt with your one line about why you picked A at the top, and let it run. When it's finished, send me:
1. The preview link
2. The two screenshots, at 360px and 1366px
3. Claude Code's reply

I'll test it, and you decide whether it replaces the live page. After that, the order is:

1. Final fixes and merge
2. Update the README, including the screenshot and your phone test
3. Video
4. Export both chats
5. Submit

The only time that matters is **3 pm for finishing the design**. Steps 2 to 5 need about three hours, and the video may take a few tries. If the redesign isn't ready by then, the current page is already good enough to submit.

## User (2026-12-29 12:09)

The redesign is built, committed and pushed to `redesign` as `4eace90`. `main` and the live site are unchanged. All 412 tests and the build pass.

**Preview:** https://between-the-filings-git-redesign-file-sure4.vercel.app

You need to be signed in to Vercel to open it. I couldn't get past the login, so I checked the same build on this computer instead. Reviewers can't open it either, unless you turn off Deployment Protection for previews in Vercel.

**Screenshots:** there are 13 at 360px and 1366px in `D:\Projects\filings-mockups\built`. They show our reading, as filed, another year, the profit chart, the findings and the whole page.

## Before I remove anything
**The year panel now shows the same sentences as an open row in the year list.** I removed nothing. I'd keep the open rows, because "Open all", printing and the sources for each sentence depend on them.

## What I checked (in Edge)
- **Sizes:** every size in rule 14 passes for all four samples, including 200% text.
- **Choices:** all 8 combinations match the engine's text exactly. The choice on the chart and the one in the findings stay in step.
- **Several doubtful years:** in a made-up file with four, only one gets the full note.
- **Keyboard, high contrast, reduced motion and printing** all work. Nothing moves on load, and bars take 0.4 seconds.
- **Accessibility:** an automated scan (axe) found no problems.
- **₹ sign:** Source Serif has it.

## What I couldn't check
- The preview itself, including its security headers.
- Real phones, Safari, Firefox, a real screen reader, a real Windows contrast theme, and page breaks on paper.

## Choices I made
**Charts**
- **Chart note:** it uses the existing chart sentence, so that sentence no longer repeats below the charts.
- **Which choice gets the full note:** the unit choice that changes the figures most. If there isn't one, it's the choice between versions.
- **"Latest version"** under 2021-22 now links to its finding.
- **"1 of 3 choices set to as filed"** moved below the revenue bars, so they don't jump.
- **Years with no accounts** can be selected too.

**Panel and layout**
- **Beside or below:** the panel sits beside the charts from about 1024px wide. It opens under the year on narrower screens, with large text, or with more than 10 years.
- **Printing** leaves the panel out, because the year list prints everything.
- **Headline:** the sentence that changed is underlined for two seconds.
- **Page width:** it's now up to 1,240px, to fit the panel.

**`CLAUDE.md`** has a new Design section and an updated file list. Rules 1 to 14 are unchanged.

**unslop conflict:** it says never to animate a bar's height. You asked for that, so your choice won.

**Before you merge:** the README screenshot still shows the old design, and `DECISIONS.md` still describes the old layout.

Do you want to keep the open rows in the year list, as I suggest, or should I remove them?

## Assistant (2026-12-29 12:09)

I'll build the branch here and compare it with the live version, so you're not relying only on Claude Code's own checks.

**[Tool: Bash]** Ran a command

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

**[Tool: Read]** Read a file

**Merge it.** I built the branch here and compared the two: this one is easier to understand, not just fancier. Someone can now flip 2023-24 on the first screen, watch the bar collapse and see the headline change. All 412 tests pass, and there were no errors or sideways scrolling at 360px or 1366px.

**Keep the open rows in the year list**, as Claude Code suggests. Printing and the sources depend on them.

Three small things to fix first:

1. **The choice on the chart looks like a chart key.** "As filed" floats outside the note with no border, so people may not realise they can click it. This is your main feature, so it has to look clickable.
2. **"See why, or change it" is out of date.** The change is now right beside it, so it should only say "See why".
3. **The panel shows the wrong filing first.** For 2019-20, "As it was filed" starts with the loan, although the text above it is about that year's accounts.

```text
The redesign works, and I want to use it. Keep the open rows in the year list. Make these last changes on the "redesign" branch:

1. The choice on the chart must look clickable. Give both options the same bordered style as the choices in the findings, with a clear selected state, and keep them side by side when there's room. "As filed" must look like a real option, not a label. Keep the note and its line to the bar.
2. Next to that choice, use the existing "See why" label instead of "See why, or change it".
3. In the year panel, list that year's accounts first under "As it was filed", then the other filings by date.

Then update the documents to match the new page:
- README: a new screenshot, and anything in "Try it", "How it works" or "Where to make changes" that's no longer true.
- DECISIONS.md: under "Page design", keep the Idea A entry as the first version. Add a short entry on the redesign: what changed, why I chose margin notes over the register, and why the filed value isn't struck through. Use the reason I gave when I picked A. If I didn't give one, ask me before writing it.

Don't change anything else. Run the tests and the build, check 360px, 768px and 1366px, then commit and push to "redesign". Don't merge until I say so.
```

**When it's finished, look at it yourself before you approve.** The preview may ask you to sign in, so run it on your laptop instead:

```
git checkout redesign
npm install
npm run dev
```

Try the choice on the chart, then select a few years. If you're happy with it, reply to Claude Code:

```text
Yes, merge "redesign" into main and push. Then confirm the tests pass on main.
```

Tell me once it's merged, and I'll check the live page. After that, no more design changes. You'll still have the whole afternoon for the video, exports and submission.

## User (2026-12-29 12:42)

The three page changes and the README are pushed to `redesign` as `c9911f2`. **`DECISIONS.md` isn't updated yet**, because you never gave a reason for picking A over B. `main` is untouched.

## What changed
1. **Choice on the chart:** both options now have the same bordered style as the choices in the findings, and the selected one gets a thicker green border. They're side by side on wide screens and stacked on a phone. The note and its line to the bar are still there.
2. **Link:** it now says "See why".
3. **Year panel:** that year's accounts come first, then the other filings by date. For 2019-20, that's S1129 and then S1102.

**README:** it has a new screenshot (168 KB) and alt text, and "Try it" now starts with the choice on the chart. "How it works" and "Where to make changes" were still true, so I left them alone.

## What I checked
- All 412 tests and the build pass.
- At 360px, 768px and 1366px, nothing overlaps or runs off the side. The other sizes in rule 14 pass too.
- All 8 combinations of choices, undo, reset and keyboard-only use still work at 360px and 1280px. The two options are also clear in high contrast.

## What I need from you
This is the entry I'd add to `DECISIONS.md` after Idea A, which I'd label as the first version. The strike-through reason is yours, from when you asked me to build A:

> **The redesign**
>
> The page now looks like a company's record file with notes in the margin. The 2023-24 choice is on the revenue chart, and selecting a year opens a panel with its story and its filings.
>
> I chose margin notes over the register because **[your reason]**.
>
> The filed value isn't struck through. A strike means "deleted" in accounts, and we didn't delete anything.

As a reminder, the register (B) looked like an account book, in two columns on a pale green page.

Why did you choose the margin notes over the register?

## Assistant (2026-12-29 12:42)

The changes are what I asked for. It just needs one sentence from you, and it's right to wait for it.

**Why did you pick A over B?** You told me "I feel A", so what made you feel that? Open both mockups again for a minute if it helps, and think about:
- Which one did you understand first?
- What did you notice about the correction in A that you didn't in B?
- Would a CA read one differently from the other?

One honest sentence is enough, even a simple one. They may ask you this in the interview, so it should be your real reason.

Also read the part about not striking through the filed value. That idea came from me, so keep it only if you agree with it and could explain it yourself.

**Then finish the redesign in this order:**

1. Reply to Claude Code with your reason.
2. Look at the page on your laptop:

```
git checkout redesign
git pull
npm install
npm run dev
```

3. If you're happy with it, send this:

```text
Add my reason to DECISIONS.md in my own words, and commit it to "redesign". Then merge "redesign" into main and push. Run the tests and the build on main, and tell me the commit ID.
```

4. Open https://between-the-filings.vercel.app on your phone and try the choice on the chart. Note your **phone model and browser**, because the README still says it hasn't been tested on a real phone.

Send me the commit ID and your phone details. I'll check the live page and give you the final README line. Then the building is done, and it's on to the video.

## User (2026-12-29 12:43)

I need both A and B to visualize 1st

## Assistant (2026-12-29 12:43)

Both mockups are still on your laptop, and they're clickable. In the VS Code terminal, run:

```
start D:\Projects\filings-mockups\a-margin-notes.html
start D:\Projects\filings-mockups\b-two-column-register.html
```

If that doesn't work, open `D:\Projects\filings-mockups` in File Explorer and double-click the two files.

**To see them side by side:** drag one tab out into its own window, then press `Win + Left` on one window and `Win + Right` on the other. For the phone view, open the 360px screenshots in the same folder.

**Do the same three things in each:**
1. Look for five seconds. What do you notice first?
2. Switch 2023-24 between lakh and crore. Which one makes the change more obvious?
3. Select 2019-20. Which one is easier to read?

Mockup A still has the line through ₹8.91 lakh, because it was made before we removed it. The finished version is on the `redesign` branch.

If you look at them and prefer B, tell me before you merge. It would mean building it again, but there's still time if you decide now.

When you've looked, tell me which one you want and what made you choose it. That sentence goes into `DECISIONS.md`.

## User (2026-12-29 12:45)

i went with A cause the bars just show the growth right away and the fixed year kinda pops out with the note right on top of it but with b i had to read across a whole table to get it and the our reading column is empty for every year except one so it just looked half done

## Assistant (2026-12-29 12:45)

That's a strong reason, and it's clearly yours. You compared how each one reads, and you spotted something neither Claude Code nor I had mentioned: B's empty column. Use it in the interview too.

If you've already looked at the finished version on the `redesign` branch and you're happy with it, paste this. I only added punctuation:

```text
Here's my reason for DECISIONS.md. Keep my wording:

"I went with A because the bars show the growth right away, and the fixed year kind of pops out with the note right on top of it. With B I had to read across a whole table to get it, and the "Our reading" column is empty for every year except one, so it just looked half done."

I agree with the part about not striking through the filed value, so keep it.

Commit this to "redesign", then merge "redesign" into main and push. Run the tests and the build on main. Give me the commit ID, and confirm nothing is left uncommitted.
```

Take out the line about the strike if you don't agree with it.

When it's merged, wait a minute for Vercel to update. Then open https://between-the-filings.vercel.app **on your phone** and try the choice on the chart.

Send me:
1. The commit ID
2. Your phone model and browser
3. Anything that looked wrong

I'll check the live page on my side. If it's fine, the building is finished and we'll move on to the video.

## User (2026-12-29 12:51)

The redesign is merged into `main`, pushed, and live at https://between-the-filings.vercel.app.

- **Commit:** `25beea6` (full ID `25beea60ec008b148ec54525e9e2ca2805e347b3`). `main` and `redesign` are both at this commit.
- **Tests on `main`:** 412 passed, none failed.
- **Build on `main`:** passes.
- **Uncommitted changes:** none.

The live site is serving this new build with its security headers.

**`DECISIONS.md`:** your reason is in word for word, and it matches mockup B. I kept the part about not striking through the filed value. I also put the Idea A entry under the heading "The first version", and added a short description of the two mockups so readers know what A and B were.

**Still to do before you submit:** the README says the Claude chats are in `ai-chats/`, but that folder is still empty. Check the chats for your email address or anything else private before you add them, because the repository is public.

## Assistant (2026-12-29 12:52)

**[Tool: mcp__remote-browser__browser_batch]** Cloud browser: Batch

**[Tool: Bash]** Ran a command

**[Tool: mcp__remote-browser__browser_take_screenshot]** Cloud browser: Take screenshot

**[Tool: Read]** Read a file

**The building is done.** The redesign is live, `main` matches it, all 412 tests pass, and the choice on the chart works at phone and laptop size. The new "As filed" button clearly looks clickable now. Please don't change the design any more.

## Next: the video

FileSure says not to ask AI for a script, so I won't write what you should say. This only covers what to have open and the order they asked for. **Write your own 5 or 6 reminder words on paper.**

| Part | Have ready |
|---|---|
| What you built | The live page |
| Follow one example | S1239: `filings.json`, then the README table "How it works", then the chart |
| Your decisions | `DECISIONS.md`. Pick two you can explain without reading |
| How you steered the AI | The A and B mockups |
| What the AI got wrong | A file with two accounts for the same year and the same date |
| How you fixed it | Load that file on the live page and show what it says now |

**Before you record:**
- [ ] Make the test file now. Copy `filings.json`, and add a second 2017-18 Accounts record with a new ID, the same date and a different revenue. Save it outside the repo and try it once.
- [ ] Camera on, notifications off, browser zoom at 100%, and only the tabs you need
- [ ] Record 30 seconds first and check the sound, your face and the screen

**While recording:**
- Aim for 6 or 7 minutes. The limit is 10.
- Use the page first, and show code only briefly.
- Pauses and small mistakes are fine. FileSure says so. If one part goes badly, carry on instead of starting again.

**Then upload it** as an **unlisted** YouTube video, or to Google Drive with "Anyone with the link", and check that it plays in incognito.

## After the video
1. Add your phone test to the README. **Which phone and browser did you use?**
2. Export the Claude Code chat, then this one
3. Commit, push and submit by 6 pm

Tell me when the video is uploaded, or if you get stuck making the test file.

## User (2026-12-29 15:29)

Ok so let's get everything ready the github , live website , the ai chat and claude code chat and then the video right

## Assistant (2026-12-29 15:30)

Yes, that's all five. I'll check what's already in place.

**[Tool: Bash]** Ran a command

**[Tool: mcp__remote-browser__browser_navigate]** Cloud browser: Navigate

**[Tool: mcp__remote-browser__browser_batch]** Cloud browser: Batch

Yes, those are the five things. The website and GitHub both open without signing in, so two are ready.

| | Status | Link or file |
|---|---|---|
| Live website | **Ready** | https://between-the-filings.vercel.app |
| GitHub | **Ready, except for the chats** | https://github.com/Larissa-Caitlin/between-the-filings |
| Claude Code chat | To do | `ai-chats/02-claude-code.md` |
| This chat | To do | `ai-chats/01-planning-and-review.md`, plus a share link |
| Video | To do | YouTube (unlisted) or Drive |

## 1. Claude Code chat (now)

In your terminal, make sure you're on `main`:

```
git checkout main
git pull
```

Then type this **in the Claude Code chat**, not the terminal:

```
/export ai-chats/02-claude-code.md
```

Open the file and search for these two:
- `I'm building a one-page site`, which is from your first prompt
- `I went with A because the bars show the growth`, which is from today

If both are there, it's complete. If you used other Claude Code chats for this project, export those too. **If the first one is missing, tell me before you go on.**

## 2. Video

Record it next, using the table in my last message. Upload it, then check that the link plays in incognito.

## 3. This chat (last)

Export it after you've finished asking me things, because anything you send later won't be in the file. Save it as `ai-chats/01-planning-and-review.md`, then click **Share** and copy the link.

Check that the file shows your own messages in full, and search it for your phone number.

## 4. Push and submit

In the README's "Known limits", change the line about real phones to name your phone and browser. Then run:

```
git add ai-chats README.md
git commit -m "Add AI chats and phone test"
git push
```

Check on GitHub that both chat files open, then submit all the links in **Send your work**. The deadline is 11:59 pm, but aim for 8 pm in case an upload is slow.

Start with step 1 and tell me whether both searches worked.

## User (2026-12-29 15:33)

before github we need the ai chats in

## Assistant (2026-12-29 15:33)

Right, the chats go in first, then the final GitHub push. You can do both now.

**1. Claude Code chat**

Type this in the Claude Code chat:

```
/export ai-chats/02-claude-code.md
```

If VS Code doesn't accept it, look for **Export conversation** in the Claude Code panel. Save the file in your project's `ai-chats` folder with that same name.

**2. This chat**

1. Open this chat in your browser and use your chat-export extension to save it as Markdown.
2. Rename the file to `01-planning-and-review.md`.
3. Move it into your project's `ai-chats` folder.

**3. Check both files in VS Code**

Open each one, press `Ctrl + F` and search for:

| File | Search for |
|---|---|
| `02-claude-code.md` | `I'm building a one-page site` |
| `01-planning-and-review.md` | `lets understand the goal` |
| `01-planning-and-review.md` | `Wrong error message for a bad record` |
| Both | your phone number, which shouldn't be there |

**4. Push them**

```
git add ai-chats
git status
git commit -m "Add AI chats"
git push
```

`git status` should list both files before you commit.

If you send more messages here after exporting, that's fine. Just export this chat again at the end, replace the file and push once more. The same goes for Claude Code.

Do step 1 first and tell me what you get: **is the first prompt in the file?** If you don't have an export extension yet, tell me and I'll help you choose one safely.

## User (2026-12-29 15:35)

I dont understand about exporting this chat do u mean the link to copy and paste or what

## Assistant (2026-12-29 15:35)

Both. FileSure asks for **two versions of this chat**: a link and a file.

**1. The link (for the submission form)**
Click **Share** at the top right of this chat, create the link and copy it. Keep it ready to paste into the form.

**2. The file (for GitHub)**
This is the whole conversation saved as a `.md` text file on your laptop. They want it because share links don't always open for them. Pasting the link into a file doesn't count.

Claude has no button for saving one chat as Markdown, which is why FileSure suggests a browser extension:

1. Open the Chrome Web Store and search for `Claude chat export markdown`.
2. Choose one that:
   - exports to **Markdown (.md)**
   - has plenty of users and recent reviews
   - asks for access only to **claude.ai**, not "all websites"
3. Install it, then refresh this chat's page.
4. Scroll to the very top of the chat so that all of it loads.
5. Click the extension and choose **Markdown**.
6. Rename the file to `01-planning-and-review.md` and move it into the `ai-chats` folder.

Then open the file and check that your first message, `lets understand the goal`, is at the top and your latest message is at the end. This chat is very long, so some extensions may miss parts of it.

Remove the extension when you're done, because it can read your Claude chats.

**Not sure which one to pick?** Send me the names of the top two or three, or a screenshot, and I'll help you check them before you install anything.

## User (2026-12-29 15:38)

ok before pushing it so create the md then push it into github and then upload git link and i need to shoot the video thats all right

## Assistant (2026-12-29 15:38)

Yes, that's right. The order is:

1. **Create the `.md` files:** this chat and the Claude Code chat, both in `ai-chats/`
2. **Push them to GitHub**
3. **Shoot the video** and upload it
4. **Submit** in the "Send your work" tab

You'll submit four links, not only the GitHub one:

- [ ] Live page: https://between-the-filings.vercel.app
- [ ] GitHub: https://github.com/Larissa-Caitlin/between-the-filings
- [ ] Share link to this chat
- [ ] Video link

Two small things to include before you push:
- **README:** under "Known limits", it still says the page hasn't been tested on real phones. Add your phone and browser there.
- **Later messages:** if you use this chat or Claude Code after exporting, export that chat again and push it before you submit. Update the share link too, if this chat has changed.

Before you press submit, open all four links in an incognito window. If they all open without signing in, you're done.

Start with the Claude Code export, and tell me if your first prompt is in the file.

## User (2026-12-29 15:39)

just give me the thing to push it into git along with claude code chat

## Assistant (2026-12-29 15:39)

First save both files in the `ai-chats` folder with these names:
- `01-planning-and-review.md` (this chat)
- `02-claude-code.md` (Claude Code chat)

Then run this in the VS Code terminal, inside your project folder:

```
git checkout main
git pull
git add ai-chats README.md
git status
git commit -m "Add AI chats"
git push
```

Before the commit, check that `git status` lists **both** files. If one is missing, it isn't in the right folder.

When it's pushed, tell me and I'll check that both files are on GitHub and complete.

## User (2026-12-29 15:39)

ok so can i cnvert this to md nothing else right

## Assistant (2026-12-29 15:39)

Yes, just convert this chat to `.md` with the extension. Don't edit it or ask an AI to rewrite it, because FileSure wants the original.

Then:
1. Rename it to `01-planning-and-review.md`.
2. Put it in the `ai-chats` folder.
3. Open it and check that your first message is at the top, your latest is at the end, and your phone number isn't in it.

The Claude Code chat is separate, so it still needs its own export: `/export ai-chats/02-claude-code.md`.

Once both files are in the folder, run the push commands from my last message.
