(() => {
  "use strict";

  const guides = {
    goals: {
      title: "Savings goals",
      what: "Tracks money you set aside for a target and shows the amount left and a savings pace until your date.",
      when: "Use it for something you want to plan ahead for, like a movie at the end of the month.",
      how: "Create a goal with a name, total cost, and target date. Use Add savings whenever you set money aside. When you pay for the outing, log the purchase in History.",
      example: "For an NPR 800 movie night, recording NPR 300 in savings leaves NPR 500 to put aside."
    },
    expense: {
      title: "Add an expense",
      what: "Records a purchase and updates your balance, spending totals, and history.",
      when: "Use it for purchases you want to track, from cash for a bus ride to a subscription charge.",
      how: "Enter what you paid, pick the date you paid it, and choose a category. Add a label such as “Bus fare” if you want to find it later. Select Save expense."
    },
    budget: {
      title: "Total budget and remaining balance",
      what: "Your budget is a single spending limit. The balance is that limit minus everything you’ve logged. The ring shows the percentage used.",
      when: "Use it when you have a fixed amount to spend and want to know how much is left.",
      how: "Select Set budget or Edit budget and enter your limit. Every recorded expense counts toward it, including expenses from earlier months."
    },
    alert: {
      title: "Budget exceeded",
      what: "This alert shows how far your recorded spending has passed your total budget.",
      when: "Use it as a cue to check your recent purchases or reconsider a purchase you’re planning.",
      how: "Open History to check your entries. Correct any mistake there, or use Edit budget if your spending limit has changed."
    },
    category: {
      title: "Spending by category",
      what: "Groups this month’s spending by category. A wider segment means a bigger share of the total.",
      when: "Use it to see where your money goes, such as whether you’ve spent more on food or transport this month.",
      how: "Pick a category when you log an expense. The colored bar and amounts update as you add purchases dated this month."
    },
    today: {
      title: "Today’s spending",
      what: "Adds up expenses dated today on your device.",
      when: "Use it for a quick check after several small purchases in one day.",
      how: "Log each purchase with the date you paid. In History, select Today from the date filter to see the entries behind the total."
    },
    week: {
      title: "This week’s spending",
      what: "Adds up expenses dated in the current Monday–Sunday week.",
      when: "Use it to check what you’ve spent since Monday before making weekend plans.",
      how: "Read the dates below the total. In History, select This week from the date filter to see those entries."
    },
    month: {
      title: "This month’s spending",
      what: "Adds up expenses dated in the current calendar month.",
      when: "Use it for a monthly check-in or to review spending before the next month begins.",
      how: "In History, select This month from the date filter to see the purchases. Use By category to see how the month’s total breaks down."
    },
    "weekly-change": {
      title: "Weekly rhythm",
      what: "Compares your spending from Monday through today with the same weekdays one week earlier.",
      when: "Use it to notice a change in your routine, such as a busier week or a few extra outings.",
      how: "Record expenses with their real dates. History updates the weekly snapshot automatically. A percentage is only a snapshot; different weeks have different plans."
    },
    history: {
      title: "Spending history",
      what: "Lists saved expenses by date, with the amount and category for each one.",
      when: "Use it to review a purchase, spot a duplicate, or correct an entry.",
      how: "Select the pencil to edit an expense or the bin to delete it. Saving a change or confirming a deletion recalculates your totals."
    },
    filters: {
      title: "Search and filter expenses",
      what: "Narrows the list of expenses shown in History.",
      when: "Use it to find one purchase quickly or review a category within a date range.",
      how: "Search for a label or category, such as “bus” or “Transport.” Pick a category or date range to narrow the list further. Clear the filters to see everything again."
    },
    export: {
      title: "Export CSV",
      what: "Downloads a spreadsheet-friendly file with every expense, including entries hidden by the current filters.",
      when: "Use it to keep a copy of your expenses or do more with them in Excel or Google Sheets.",
      how: "After you’ve logged at least one expense, select Export CSV. Open the downloaded file in your spreadsheet app."
    },
    storage: {
      title: "Saved in this browser",
      what: "Your budget and expenses are saved in this browser profile for this exact app address.",
      when: "This lets you close the app and come back to the same ledger later.",
      how: "Reopen the app at the same address in the same browser profile. Use Export CSV before clearing browser data or switching devices if you want a copy of your expenses."
    },
    currency: {
      title: "Currency",
      what: "Sets which currency the app displays for your budget and expenses. Enter your amounts in that currency.",
      when: "Use it when setting up your tracker in the currency you normally spend, such as NPR.",
      how: "Select your currency in the budget form before entering expenses and save the budget."
    }
  };

  const dialog = document.getElementById("feature-guide");
  const title = document.getElementById("guide-heading");
  const what = document.getElementById("guide-what");
  const when = document.getElementById("guide-when");
  const how = document.getElementById("guide-how");
  const example = document.getElementById("guide-example");
  const exampleText = document.getElementById("guide-example-text");

  for (const button of document.querySelectorAll("[data-guide]")) {
    button.addEventListener("click", () => {
      const guide = guides[button.dataset.guide];
      title.textContent = guide.title;
      what.textContent = guide.what;
      when.textContent = guide.when;
      how.textContent = guide.how;
      example.hidden = !guide.example;
      exampleText.textContent = guide.example ?? "";
      button.focus({ preventScroll: true });
      dialog.showModal();
      title.focus({ preventScroll: true });
    });
  }
})();
