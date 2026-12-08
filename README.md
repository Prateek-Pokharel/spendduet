# SpendDuet

SpendDuet is a local, mobile-first money planner. It helps you see what you have spent, build a plan for a savings goal, and understand your spending history. Its three focused views are Overview, Goals, and History. The app uses static HTML, CSS, and JavaScript; it needs no account, package install, or server-side database.

## Run locally

Unzip the project and open `index.html` in a current browser. For more reliable saving between visits, run it on localhost. From the extracted folder, run:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [SpendDuet on localhost](http://127.0.0.1:8000/). Use the same address and browser profile each time. Stop the server with Ctrl+C. File-open browser storage behavior can vary. See [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).

## The three views

- **Overview**: Remaining budget, budget ring, monthly category breakdown, and daily, weekly, and monthly spending totals. The budget is one overall limit and counts every recorded expense.
- **Goals**: Name a personal reason to save, set a target and date, see progress, and get an approximate daily and weekly pace. Quick ideas include a movie night, rainy-day buffer, and weekend trip. Add savings only when you have actually set the money aside.
- **History**: Search, filter, edit, delete, and export expenses. Summary cards show this month’s total, the highest-spend category, and spending from Monday through today compared with the same weekdays last week. This is a neutral snapshot, not a score.

Use the circled **i** buttons beside features for short guides to what they do, when they can help, and how to use them.

## Assumptions and limits

- The budget is one overall limit, not a monthly budget that resets. It is reduced by all recorded expenses, including older entries. The daily, weekly, and monthly totals are date-based views of those same entries.
- Enter expenses and the budget in the selected display currency. A goal can keep its own currency. SpendDuet does not convert currencies or connect to a bank.
- A savings contribution records money you have already set aside. SpendDuet cannot transfer funds or verify an account balance. Suggested daily and weekly amounts are estimates based on the goal date and may round up to the smallest currency unit.
- The ledger is saved in this browser profile for this exact site address. It is not synced between devices or included in the CSV. Opening a hosted copy or a different local address creates a separate browser ledger. Export a CSV before clearing browser data.

## Acceptance checks

Use a fresh browser profile or clear the browser’s local tracker data before running these examples.

| Check | Expected result |
| --- | --- |
| Set a $100 budget and log a $120 Food & drink expense dated today. | Overview shows −$20 remaining, a budget alert, $120 for today, this week, and this month; History contains the entry. Reload and confirm it remains. |
| Create a “Movie night” goal for $80 in 30 days. Open **Add savings** and inspect the suggested pace. | The goal shows progress and an estimated pace. The suggestion does not change the saved amount unless you choose **Use daily pace** and confirm. Goal contributions do not alter expense history or the spending budget. |
| Add expenses on matching weekdays in this week and the preceding week. | History compares Monday through today with the same weekdays last week, reports the direction and percentage when the previous period is non-zero, and shows both totals. |
| Search for an expense, filter by category/date, edit it, then delete another expense. | The visible history responds to the filters, and all affected totals and the remaining budget recalculate after edits and deletion. |
| Open the site at 320, 390, and 720 CSS pixels wide. | Navigation, form controls, and cards remain usable without horizontal page overflow. |
| Open the site in a current browser. | A SpendDuet icon appears in the browser tab and the SpendDuet wordmark appears in the header. |

## Research that informed the design

A field experiment with 6,056 low-income users found that aligning a savings goal with a person’s preferences was associated with a higher likelihood of reaching a savings target. CFPB guidance recommends breaking savings into a weekly target, and CFPB research on a savings app found regular, guaranteed savings rules were associated with greater accumulation than rules triggered by spending. These findings informed personal goal names and visible, smaller daily and weekly pace suggestions. SpendDuet records plans only; it does not automate deposits, and research findings do not guarantee an individual result.

- [Matz, Gladstone & Farrokhnia (2023), “Leveraging psychological fit to encourage saving behavior”](https://pubmed.ncbi.nlm.nih.gov/36848048/)
- [CFPB (2022), “Consumer Savings App Strategies and Savings Outcomes”](https://www.consumerfinance.gov/data-research/research-reports/consumer-savings-app-strategies-and-savings-outcomes/)
- [CFPB, Your Money, Your Goals: Savings plan worksheet](https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_financial-empowerment_toolkit.pdf#page=46)
- [CFPB, “Perceived Financial Preparedness, Saving Habits, and Financial Security”](https://www.consumerfinance.gov/data-research/research-reports/perceived-financial-preparedness-saving-habits-and-financial-security/)

## Upload to GitHub

Extract the zip and upload the files inside it to the root of your repository. `index.html` is the entry point. To publish the static site, open **Settings → Pages**, choose **Deploy from a branch**, then select your branch and **/(root)**. See [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
