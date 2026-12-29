# Decisions

Judgement calls and the reasons for them go here.

## Page design

### The first version

There were two ideas for the first screen. Idea A put the headline and key numbers at the top, with the chart below at full width. Idea B put the headline and key numbers on the left, with the chart beside them on the right.

I chose Idea A because each year gets enough room for its numbers and notes, so nothing gets squeezed. The year list uses rows, and the charts use columns on a laptop. On a phone the charts become compact rows, and you still just scroll down year by year.

### The redesign

The page now looks like a company's record file with notes in the margin. The 2023-24 choice is on the revenue chart, and selecting a year opens a panel with its story and its filings.

There were two new mockups. A had columns with our reading as a note in the margin. B was a register, like an account book, with a row for each year and columns for "As filed" and "Our reading".

I went with A because the bars show the growth right away, and the fixed year kind of pops out with the note right on top of it. With B I had to read across a whole table to get it, and the "Our reading" column is empty for every year except one, so it just looked half done.

The filed value isn't struck through. A strike means "deleted" in accounts, and we didn't delete anything.

## The data

### Why let readers switch between our reading and as filed?

Honestly, some of my fixes are just guesses. 2023-24 is probably in crore, but only the company would know for sure. A CA wouldn't really trust a number I changed if they can't see the original. So I let them flip between both, and the whole page updates so they can see what changes. It keeps things transparent.

### Why show 2023-24 as crore first?

The years around it are 6.38 crore and 11.25 crore. If I show 8.91 lakh, the chart looks like the company basically crashed that year, which probably never happened. Most people only look for about a minute, so they'd just see the crash and get the wrong idea. It's still marked as our reading, and anyone can switch it back to what was filed.

### Why use the revised 2021-22 accounts?

The second one was filed later and it's literally marked "Revised", so it should be the corrected version. I don't just throw the first one away. It's still shown in the findings with both sets of numbers, and there's a switch to view the first version.

### Why not guess the loan repayment date?

The repayment sits between the 2022 and 2023 filings in the file, so maybe it happened around then. But that's just where it is in the list, not an actual date. If I put it in a year, I'd basically be making up a date. So I call it unclear and leave it out of every year, and you can still switch to the filed date.

### Why leave 2020-21 blank?

There's no data for that year, so anything I put there would be made up. On a chart it would look like a real number and people would trust it. 2019-20 was a loss and 2021-22 was a profit, so a line across would just guess how it went from one to the other, which I can't know. Leaving it blank is more honest, and the page says no accounts were found for that year.

## How it's built

### Why no backend, and no AI in the page?

No backend because the data is tiny, so the browser can do everything. When someone uploads a file, it never leaves their computer, which is better for privacy. It's also free to host and less can break.

No AI in the page because AI can make up numbers or say something different every time, and this is financial data, so it has to be exact. The text comes from rules in the code, and the same file always gives the same story, which you can trace back to a filing.

### Which design skills did I use and reject?

We used unslop, and break-ui from Emil Kowalski's repo. I rejected the other two, impeccable and taste-skill, because these two already cover what they have, and I didn't want to use too many skills.

## Checking the work

### What did my own review find that Claude Code's missed?

I tested the live page with a broken date and saw the revenue still showed in the chart. But further down, the page said part or all of the record couldn't be read, so it was contradicting itself.

### What did the AI get wrong, and how did I notice?

I tried a file with two accounts for the same year, filed on the exact same date but with different revenue. The page just called one the first version and the other the latest. How would it even know? They're the same date. It was basically guessing and showing it like a fact, and someone could end up trusting the wrong numbers. Now it says we can't tell which is newer, so you know it's unclear.

## What would I do next?

First I'd try it with real MCA filings, because it's only been tested on made-up files and real data is way messier. That's where it would actually break. Then I'd fix the case where two wrong years sit next to each other. Right now it checks each year against the ones around it, so if both are off, it might just miss it.
