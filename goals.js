(() => {
  "use strict";

  const dialog = $("goal-dialog");
  const form = $("goal-form");
  const list = $("goals-list");
  let activeId = null;
  let mode;
  let goalCurrency;
  let opener;
  let original;
  let saving = false;
  const goalsOf = (ledger) => ledger.goals ?? [];
  const money = (value, currency) => new Intl.NumberFormat(locale, { style: "currency", currency })
    .format(value / 10 ** currencyDigits(currency));

  function openGoal(button, nextMode, goal) {
    opener = button;
    original = goal;
    mode = nextMode;
    activeId = goal?.id ?? null;
    goalCurrency = goal?.currency ?? state.currency;
    const adding = mode === "contribute";
    form.reset();
    $("goal-title").textContent = adding ? "Add savings" : goal ? "Edit savings goal" : "New savings goal";
    $("goal-intro").textContent = adding
      ? "Record money you’ve already set aside for " + goal.name + ". No transfer is made."
      : "Name your plan, choose a target date, and decide how much to set aside.";
    $("goal-details").hidden = adding;
    $("goal-saved-field").hidden = adding;
    $("goal-name").required = !adding;
    $("goal-date").required = !adding;
    $("delete-goal").hidden = mode !== "edit";
    $("goal-amount-label").textContent = (adding ? "Amount saved" : "Target amount") + " (" + goalCurrency + ")";
    $("goal-name").value = goal?.name ?? "";
    const today = new Date();
    $("goal-date").value = goal?.due ?? dateKey(new Date(today.getFullYear(), today.getMonth() + 1, 0));
    $("goal-amount").value = goal && !adding ? amountText(goal.target, goalCurrency) : "";
    $("goal-saved").value = goal ? amountText(goal.saved, goalCurrency) : "";
    const paceTip = $("goal-pace-suggestion");
    paceTip.hidden = !adding;
    if (adding && goal) {
      const left = Math.max(0, goal.target - goal.saved);
      const days = Math.max(1, daysUntil(goal.due));
      const daily = Math.ceil(left / days);
      $("goal-pace-copy").textContent = "Your current plan is about " + money(daily, goalCurrency) + " per day. This is only a suggestion; savings are recorded when you confirm an amount.";
      $("use-daily-pace").dataset.amount = amountText(daily, goalCurrency);
    }
    $("goal-error").textContent = "";
    dialog.showModal();
    $(adding ? "goal-amount" : "goal-name").focus();
  }

  function daysUntil(due) {
    const utc = (day) => Date.parse(day + "T00:00:00Z");
    return (utc(due) - utc(dateKey())) / 86_400_000;
  }

  function goalButton(label, css, action, goal) {
    const button = makeElement("button", "button " + css, label);
    button.type = "button";
    button.dataset.goal = goal.id;
    button.dataset.mode = action;
    button.setAttribute("aria-label", label + " for " + goal.name);
    button.addEventListener("click", () => openGoal(button, action, goal));
    return button;
  }

  function renderGoals() {
    const goals = goalsOf(state);
    const focused = list.contains(document.activeElement) ? document.activeElement.dataset : null;
    $("goals-empty").hidden = goals.length > 0;
    $("goal-count").textContent = goals.length + (goals.length === 1 ? " goal" : " goals");
    const priority = $("goal-priority");
    priority.replaceChildren();
    if (goals.length) {
      const goal = [...goals].sort((a, b) => Number(a.saved >= a.target) - Number(b.saved >= b.target) || a.due.localeCompare(b.due))[0];
      const left = Math.max(0, goal.target - goal.saved);
      const days = Math.max(0, daysUntil(goal.due));
      const card = makeElement("article", "priority-goal");
      const copy = makeElement("div", "priority-copy");
      copy.append(makeElement("span", "eyebrow", "YOUR NEXT MILESTONE"),
        makeElement("h2", "", goal.name),
        makeElement("p", "", left ? (days > 0 ? money(left, goal.currency) + " to go · about " + money(Math.ceil(left / days), goal.currency) + " a day by your date" : money(left, goal.currency) + " left · target date passed") : "You made it. This goal is complete."));
      const jump = makeElement("button", "button outline", "+ Add a little");
      jump.type = "button";
      jump.addEventListener("click", () => openGoal(jump, "contribute", goal));
      card.append(copy, jump);
      priority.append(card);
    }
    list.replaceChildren(...goals.map((goal) => {
      const card = makeElement("article", "goal-card");
      const heading = makeElement("h3", "", goal.name);
      const left = Math.max(0, goal.target - goal.saved);
      const progress = makeElement("progress");
      progress.max = goal.target;
      progress.value = Math.min(goal.saved, goal.target);
      progress.setAttribute("aria-label", "Savings progress for " + goal.name);
      const totals = makeElement("p", "goal-progress-label",
        money(goal.saved, goal.currency) + " saved of " + money(goal.target, goal.currency));
      const due = makeElement("p", "goal-due", "TARGET DATE  ·  " + longDate.format(fromDateKey(goal.due)));
      const days = daysUntil(goal.due);
      const weeks = Math.max(1, Math.ceil(days / 7));
      const daily = days > 0 ? Math.ceil(left / days) : left;
      const weekly = days > 0 ? Math.ceil(left / weeks) : left;
      let message = "Goal reached!";
      if (left > 0) {
        const amountLeft = money(left, goal.currency) + " left";
        message = days > 0
          ? amountLeft + " · " + money(Math.ceil(left / days), goal.currency) + " per day for " + days + (days === 1 ? " day" : " days")
          : amountLeft + (days === 0 ? " · Due today" : " · Target date passed");
      }
      card.classList.toggle("reached", left === 0);
      const actions = makeElement("div", "goal-actions");
      if (left > 0) actions.append(goalButton("+ Add savings", "primary", "contribute", goal));
      else {
        const reached = makeElement("span", "button outline goal-complete", "Goal reached ✓");
        actions.append(reached);
      }
      actions.append(goalButton("Edit goal", "outline", "edit", goal));
      const targetLine = makeElement("div", "goal-amounts");
      targetLine.append(makeElement("span", "goal-saved", money(goal.saved, goal.currency) + " saved"),
        makeElement("span", "goal-target", money(goal.target, goal.currency) + " target"));
      const pace = makeElement("div", "goal-pace");
      pace.append(makeElement("div", "goal-pace-item", money(daily, goal.currency) + " / day"),
        makeElement("div", "goal-pace-item", money(weekly, goal.currency) + " / week"));
      const note = makeElement("p", "goal-remaining", message);
      card.append(makeElement("div", "goal-card-top"), heading, totals, progress, targetLine, due);
      card.querySelector(".goal-card-top").append(makeElement("span", "goal-type", /emergency|rainy/i.test(goal.name) ? "RAINY DAY" : "YOUR NEXT THING"));
      card.append(pace, note, actions);
      return card;
    }));
    if (focused) restoreGoalFocus(focused.goal, focused.mode);
  }

  function restoreGoalFocus(id, action) {
    const match = [...list.querySelectorAll("button")].find((button) => button.dataset.goal === id && button.dataset.mode === action);
    (match || $("new-goal")).focus({ preventScroll: true });
  }

  async function saveGoal(change, message) {
    saving = true;
    const buttons = [...form.querySelectorAll("button")];
    for (const button of buttons) button.disabled = true;
    try {
      if (!await saveChange(change)) {
        $("goal-error").textContent = "This goal changed in another tab, or this amount would go past its target. Check the remaining amount and try again.";
        return;
      }
      dialog.close();
      renderGoals();
      restoreGoalFocus(activeId, mode);
      announce(message);
    } catch {
      $("goal-error").textContent = "Couldn’t save. Check that browser storage is available and try again.";
    } finally {
      saving = false;
      for (const button of buttons) button.disabled = false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const rawAmount = $("goal-amount").value.trim();
    const amount = parseAmount($("goal-amount").value, goalCurrency);
    if (amount === null) {
      $("goal-error").textContent = amountError(goalCurrency);
      $("goal-amount").focus();
      return;
    }
    if (mode === "contribute") {
      saveGoal((latest) => {
        const goals = goalsOf(latest);
        const current = goals.find((goal) => goal.id === activeId);
        if (!current || !validMinorAmount(current.saved + amount) || current.saved + amount > current.target) return null;
        return { ...latest, goals: goals.map((goal) => goal.id === activeId ? { ...goal, saved: goal.saved + amount } : goal) };
      }, "Savings recorded");
      return;
    }
    const name = $("goal-name").value.trim();
    const due = $("goal-date").value;
    const saved = parseAmount($("goal-saved").value.trim() || "0", goalCurrency, true);
    if (!name || !validDate(due, "9999-12-31") || saved === null || saved > amount) {
      $("goal-error").textContent = "Enter a name, a valid date, and an amount saved that does not exceed the target.";
      return;
    }
    const goal = { id: activeId ?? newId(), name, due, target: amount, saved, currency: goalCurrency };
    saveGoal((latest) => {
      const goals = goalsOf(latest);
      const current = goals.find((entry) => entry.id === activeId);
      if (activeId && (!current || current.saved !== original.saved || current.target !== original.target
          || current.name !== original.name || current.due !== original.due)) return null;
      return { ...latest, goals: activeId ? goals.map((entry) => entry.id === activeId ? goal : entry) : [...goals, goal] };
    }, "Goal saved");
  });

  $("delete-goal").addEventListener("click", () => {
    if (!window.confirm("Delete this savings goal?")) return;
    saveGoal((latest) => ({ ...latest, goals: goalsOf(latest).filter((goal) => goal.id !== activeId) }), "Goal deleted");
  });

  dialog.addEventListener("cancel", (event) => { if (saving) event.preventDefault(); });
  dialog.addEventListener("close", () => {
    if (opener?.isConnected && document.activeElement === document.body) opener.focus();
  });
  $("new-goal").addEventListener("click", (event) => openGoal(event.currentTarget, "create"));
  $("use-daily-pace").addEventListener("click", () => {
    $("goal-amount").value = $("use-daily-pace").dataset.amount || "";
    $("goal-amount").focus();
  });
  for (const idea of document.querySelectorAll("[data-goal-template]")) {
    idea.addEventListener("click", (event) => {
      openGoal(event.currentTarget, "create");
      $("goal-name").value = idea.dataset.goalTemplate;
      $("goal-name").focus();
    });
  }
  document.addEventListener("ledger-rendered", renderGoals);
  renderGoals();
})();
