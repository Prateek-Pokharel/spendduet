"use strict";

const STORAGE_KEY = "spendloop.v1"; // Preserve budgets and expenses from the original release.
const MAX_AMOUNT = 9_999_999_999;
const MIN_DATE = "1900-01-01";
const currencies = ["USD", "NPR", "EUR", "GBP", "INR", "CAD", "AUD", "NZD", "SGD", "AED", "CHF", "JPY"];
const categories = [
  { id: "food", name: "Food & drink", color: "#8151df", tint: "#f0e8ff" },
  { id: "transport", name: "Transport", color: "#31886c", tint: "#e0f6ea" },
  { id: "shopping", name: "Shopping", color: "#c15e32", tint: "#ffeadf" },
  { id: "bills", name: "Bills & housing", color: "#4174bb", tint: "#e6effd" },
  { id: "fun", name: "Entertainment", color: "#bd4f87", tint: "#fce6f2" },
  { id: "health", name: "Health", color: "#98801b", tint: "#fff5d4" },
  { id: "education", name: "Education", color: "#327f8e", tint: "#e0f6f8" },
  { id: "other", name: "Other", color: "#737287", tint: "#eeedf4" }
];
const categoryById = new Map(categories.map((category) => [category.id, category]));
const $ = (id) => document.getElementById(id);
const locale = navigator.language;
const shortDate = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
const longDate = new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const monthDate = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
const currencyNames = new Intl.DisplayNames(locale, { type: "currency" });
const blankState = () => ({ budget: null, currency: "USD", expenses: [] });
let storageAvailable = true;
let state;
let lastDay;
let editingId = null;
let expenseCurrency;
let deletingId = null;
let toastTimer;
let moneyFormatter;

function dateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return [date.getFullYear(), month, day].join("-");
}

function fromDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function validDate(key, today) {
  return typeof key === "string" && /^\d{4}-\d{2}-\d{2}$/.test(key)
    && key >= MIN_DATE && key <= today && dateKey(fromDateKey(key)) === key;
}

function getPeriods(now = new Date()) {
  const today = dateKey(now);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return { today, monday, sunday, week: dateKey(monday), month: today.slice(0, 7) };
}

function isInPeriod(date, periods, period) {
  switch (period) {
    case "today": return date === periods.today;
    case "week": return date >= periods.week && date <= periods.today;
    case "month": return date.startsWith(periods.month) && date <= periods.today;
    default: return true;
  }
}

function currencyDigits(currency) {
  return currency === "JPY" ? 0 : 2;
}

function parseAmount(value, currency, allowZero = false) {
  const input = value.trim();
  const digits = currencyDigits(currency);
  const pattern = digits === 0 ? /^\d+$/ : /^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/;
  if (!pattern.test(input)) return null;
  const [whole, fraction = ""] = input.split(/[.,]/);
  const minor = Number(whole) * 10 ** digits + Number(fraction.padEnd(digits, "0"));
  const minimum = allowZero ? 0 : 1;
  return Number.isSafeInteger(minor) && minor >= minimum && minor <= MAX_AMOUNT ? minor : null;
}

function amountText(amount, currency = state.currency) {
  return (amount / 10 ** currencyDigits(currency)).toFixed(currencyDigits(currency));
}

function formatMoney(amount) {
  return moneyFormatter.format(amount / 10 ** currencyDigits(state.currency));
}

function setCurrencyFormatter() {
  moneyFormatter = new Intl.NumberFormat(locale, { style: "currency", currency: state.currency });
}

function readState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return blankState();
  const data = JSON.parse(raw);
  if (!data || !currencies.includes(data.currency) || !Array.isArray(data.expenses)
      || (data.budget !== null && !validMinorAmount(data.budget))) {
    throw new Error("Invalid stored budget.");
  }
  const ids = new Set();
  for (const expense of data.expenses) {
    if (!expense || typeof expense.id !== "string" || ids.has(expense.id)
        || !validMinorAmount(expense.amount) || typeof expense.date !== "string"
        || !/^\d{4}-\d{2}-\d{2}$/.test(expense.date) || expense.date < MIN_DATE
        || dateKey(fromDateKey(expense.date)) !== expense.date || !categoryById.has(expense.category)
        || typeof expense.note !== "string" || !Number.isFinite(expense.createdAt)) {
      throw new Error("Invalid stored expense.");
    }
    ids.add(expense.id);
  }
  return data;
}

function validMinorAmount(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= MAX_AMOUNT;
}

function readInitialState() {
  try {
    return readState();
  } catch {
    storageAvailable = false;
    $("storage-message").textContent = "Saved data is unavailable. Changes in this tab last until you close or reload it.";
    $("storage-label").textContent = "This session only";
    return blankState();
  }
}

async function saveChange(change) {
  const commit = () => {
    const latest = storageAvailable ? readState() : state;
    const updated = change(latest);
    if (!updated) return false;
    if (storageAvailable) localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    state = updated;
    return true;
  };

  if (storageAvailable && navigator.locks && location.protocol !== "file:") {
    return navigator.locks.request(STORAGE_KEY, commit);
  }
  return commit();
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function icon(name) {
  const element = makeElement("span", "icon " + name);
  element.setAttribute("aria-hidden", "true");
  return element;
}

function setCategoryStyle(element, category) {
  element.style.setProperty("--category-color", category.color);
  element.style.setProperty("--category-tint", category.tint);
}

function renderBudget(spending) {
  const hasBudget = state.budget !== null;
  const balance = hasBudget ? state.budget - spending : 0;
  const over = hasBudget && balance < 0;
  const percentage = hasBudget ? spending / state.budget * 100 : 0;
  const displayPercent = percentage > 999 ? "999%+" : Math.round(percentage) + "%";

  $("budget-card").classList.toggle("over", over);
  $("balance").textContent = hasBudget ? formatMoney(balance) : "—";
  $("balance").classList.toggle("long", $("balance").textContent.length > 11);
  $("budget-status").textContent = hasBudget ? "Across all recorded expenses" : "Set a budget to see what’s left.";
  $("budget-limit").textContent = hasBudget ? formatMoney(state.budget) : "—";
  $("budget-spent").textContent = formatMoney(spending);
  $("edit-budget").textContent = hasBudget ? "Edit budget" : "Set budget";
  $("percent-used").textContent = hasBudget ? displayPercent : "—";
  $("budget-meter").setAttribute("aria-label", hasBudget ? displayPercent + " of total budget used" : "No budget set");
  $("budget-meter").style.setProperty("--progress", Math.min(100, percentage) + "%");

  const alert = $("budget-alert");
  const message = over ? "You’re " + formatMoney(-balance) + " over your total budget." : "";
  if (alert.dataset.message !== message) {
    alert.dataset.message = message;
    alert.replaceChildren();
    if (over) {
      const mark = makeElement("span", "alert-mark", "!");
      mark.setAttribute("aria-hidden", "true");
      alert.append(mark, makeElement("strong", "", "Budget exceeded"), makeElement("span", "", message));
    }
  }
  updateHistoryInsights();
}

function renderBreakdown(monthly, totals) {
  const strip = $("category-strip");
  const list = $("category-list");
  const active = categories.filter((category) => totals.has(category.id))
    .sort((a, b) => totals.get(b.id) - totals.get(a.id));
  const breakdown = active.length ? active : categories.slice(0, 3);
  const segments = [];
  const rows = [];

  for (const category of breakdown) {
    const amount = totals.get(category.id);
    if (amount) {
      const segment = makeElement("span");
      setCategoryStyle(segment, category);
      segment.style.flexGrow = String(amount / monthly);
      segments.push(segment);
    }
    const row = makeElement("li");
    setCategoryStyle(row, category);
    const dot = makeElement("span", "category-dot");
    dot.setAttribute("aria-hidden", "true");
    row.append(dot, makeElement("span", "", category.name), makeElement("strong", "", amount ? formatMoney(amount) : "—"));
    rows.push(row);
  }
  strip.replaceChildren(...segments);
  list.replaceChildren(...rows);
  $("breakdown-note").hidden = active.length > 0;
}

function expenseTitle(expense) {
  return expense.note || categoryById.get(expense.category).name;
}

function expenseButton(action, expense) {
  const button = makeElement("button", "icon-button");
  button.type = "button";
  button.dataset.action = action;
  button.dataset.id = expense.id;
  const label = (action === "edit" ? "Edit " : "Delete ") + expenseTitle(expense);
  button.setAttribute("aria-label", label);
  button.title = label;
  button.append(icon(action === "edit" ? "pencil" : "trash"));
  return button;
}

function expenseRow(expense) {
  const category = categoryById.get(expense.category);
  const item = makeElement("article", "history-item");
  const name = makeElement("div", "expense-name");
  const badge = makeElement("span", "category-badge");
  badge.setAttribute("aria-hidden", "true");
  setCategoryStyle(badge, category);
  badge.append(makeElement("span", "category-dot"));
  const title = makeElement("div");
  title.append(makeElement("strong", "", expenseTitle(expense)));
  if (expense.note) title.append(makeElement("small", "", category.name));
  name.append(badge, title);

  const date = makeElement("time", "", shortDate.format(fromDateKey(expense.date)));
  date.dateTime = expense.date;
  if (expense.date.slice(0, 4) !== lastDay.slice(0, 4)) date.textContent = longDate.format(fromDateKey(expense.date));
  const amount = makeElement("span", "expense-total", formatMoney(expense.amount));
  const actions = makeElement("div", "row-actions");
  actions.append(expenseButton("edit", expense), expenseButton("delete", expense));
  item.append(name, date, amount, actions);
  return item;
}

function sortedExpenses(expenses) {
  return [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

function updateHistoryInsights() {
  const periods = getPeriods();
  const monthExpenses = state.expenses.filter((expense) => isInPeriod(expense.date, periods, "month"));
  const totals = new Map();
  for (const expense of monthExpenses) totals.set(expense.category, (totals.get(expense.category) || 0) + expense.amount);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
  const monthTotal = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  $("history-month-total").textContent = formatMoney(monthTotal);
  $("history-top-category").textContent = top ? categoryById.get(top[0]).name : "No data yet";
  $("history-top-detail").textContent = top ? formatMoney(top[1]) + " this month" : "Log your first purchase to see a pattern.";

  const today = fromDateKey(periods.today);
  const previousStart = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7));
  const previousEnd = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));
  const previousWeek = state.expenses.filter((expense) => expense.date >= previousStart && expense.date <= previousEnd)
    .reduce((sum, expense) => sum + expense.amount, 0);
  const currentWeek = state.expenses.filter((expense) => isInPeriod(expense.date, periods, "week"))
    .reduce((sum, expense) => sum + expense.amount, 0);
  let weeklyLabel = "Same as last week";
  if (previousWeek === 0 && currentWeek === 0) weeklyLabel = "No spending in either period";
  else if (previousWeek === 0) weeklyLabel = "Spending logged this week";
  else if (currentWeek === 0) weeklyLabel = "No spending logged this week";
  else {
    const change = Math.round(Math.abs(currentWeek - previousWeek) / previousWeek * 100);
    weeklyLabel = currentWeek < previousWeek ? "↓ " + change + "%" : currentWeek > previousWeek ? "↑ " + change + "%" : "Same as last week";
  }
  $("weekly-change").textContent = weeklyLabel;
  $("weekly-detail").textContent = formatMoney(currentWeek) + " this week · " + formatMoney(previousWeek) + " on the same days last week";

  const activeGoals = (state.goals || []).filter((goal) => goal.saved < goal.target);
  const lastExpense = sortedExpenses(state.expenses)[0];
  if (!lastExpense) {
    $("history-reflection").textContent = "You’re building your money picture.";
    $("history-reflection-detail").textContent = "Every entry helps your next decision.";
  } else if (activeGoals.length) {
    $("history-reflection").textContent = "Still saving for " + activeGoals[0].name + "?";
    $("history-reflection-detail").textContent = "Check your goal pace, then decide what feels manageable.";
  } else {
    $("history-reflection").textContent = "A useful moment to check in.";
    $("history-reflection-detail").textContent = "Your latest entry was " + expenseTitle(lastExpense) + " · " + formatMoney(lastExpense.amount) + ".";
  }
}

function renderHistory(periods = getPeriods()) {
  const search = $("search").value.trim().toLocaleLowerCase(locale);
  const category = $("category-filter").value;
  const period = $("date-filter").value;
  const filtered = state.expenses.filter((expense) => {
    const label = (expense.note + " " + categoryById.get(expense.category).name).toLocaleLowerCase(locale);
    return (!category || expense.category === category) && isInPeriod(expense.date, periods, period)
      && (!search || label.includes(search));
  });
  const history = $("history-list");
  const focused = history.contains(document.activeElement) ? document.activeElement : null;
  const fragment = document.createDocumentFragment();
  for (const expense of sortedExpenses(filtered)) fragment.append(expenseRow(expense));
  history.replaceChildren(fragment);
  if (focused) focusHistoryButton(focused.dataset.id, focused.dataset.action);
  $("history-count").textContent = filtered.length + (filtered.length === 1 ? " expense shown" : " expenses shown");
  $("empty-state").hidden = filtered.length > 0;
  $("empty-title").textContent = state.expenses.length ? "No expenses match these filters" : "No expenses yet";
  $("empty-action").textContent = state.expenses.length ? "Clear filters" : "Log your first expense";
  $("export").disabled = !state.expenses.length;
}

function render() {
  const periods = getPeriods();
  lastDay = periods.today;
  const now = fromDateKey(periods.today);
  setCurrencyFormatter();
  $("current-date").dateTime = periods.today;
  $("date-label").textContent = longDate.format(now);
  $("day-range").textContent = shortDate.format(now);
  $("week-range").textContent = shortDate.formatRange(periods.monday, periods.sunday);
  $("month-range").textContent = monthDate.format(now);

  let spending = 0;
  let daily = 0;
  let weekly = 0;
  let monthly = 0;
  const categoryTotals = new Map();
  for (const expense of state.expenses) {
    spending += expense.amount;
    if (isInPeriod(expense.date, periods, "today")) daily += expense.amount;
    if (isInPeriod(expense.date, periods, "week")) weekly += expense.amount;
    if (isInPeriod(expense.date, periods, "month")) {
      monthly += expense.amount;
      categoryTotals.set(expense.category, (categoryTotals.get(expense.category) || 0) + expense.amount);
    }
  }
  $("daily-total").textContent = formatMoney(daily);
  $("weekly-total").textContent = formatMoney(weekly);
  $("monthly-total").textContent = formatMoney(monthly);
  renderBudget(spending);
  renderBreakdown(monthly, categoryTotals);
  renderHistory(periods);
  document.dispatchEvent(new Event("ledger-rendered"));
}

function focusHistoryButton(id, action) {
  const button = [...$("history-list").querySelectorAll("button")].find(
    (candidate) => candidate.dataset.id === id && candidate.dataset.action === action
  );
  (button || $("search")).focus({ preventScroll: true });
}

function openExpense(expense, draft = {}) {
  editingId = expense?.id ?? null;
  expenseCurrency = state.currency;
  const entry = expense ?? draft;
  $("expense-dialog-heading").textContent = expense ? "Edit expense" : "Add expense";
  $("save-expense").textContent = expense ? "Save changes" : "Save expense";
  $("expense-amount").value = entry.amount ? amountText(entry.amount) : "";
  $("expense-date").max = dateKey();
  $("expense-date").value = expense?.date ?? dateKey();
  $("expense-category").value = entry.category ?? "";
  $("expense-note").value = entry.note ?? "";
  $("expense-error").textContent = "";
  $("expense-currency").textContent = expenseCurrency;
  $("expense-amount").placeholder = currencyDigits(expenseCurrency) ? "0.00" : "0";
  $("expense-dialog").showModal();
}

function openBudget() {
  $("budget-dialog-heading").textContent = state.budget === null ? "Set total budget" : "Edit total budget";
  $("budget-amount").value = state.budget === null ? "" : amountText(state.budget);
  $("budget-amount").placeholder = currencyDigits(state.currency) ? "0.00" : "0";
  $("currency").value = state.currency;
  $("budget-error").textContent = "";
  $("budget-dialog").showModal();
}

function newId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function announce(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  toastTimer = setTimeout(() => { $("toast").textContent = ""; }, 3500);
}

function clearFilters() {
  for (const id of ["search", "category-filter", "date-filter"]) $(id).value = "";
}

function amountError(currency, allowZero = false) {
  const maximum = new Intl.NumberFormat(locale, { style: "currency", currency })
    .format(MAX_AMOUNT / 10 ** currencyDigits(currency));
  const precision = currencyDigits(currency) ? "with up to two decimal places" : "as a whole number";
  const minimum = allowZero ? "an amount of zero or more" : "a positive amount";
  return "Enter " + minimum + " " + precision + ", up to " + maximum + ".";
}

async function submitBudget(event) {
  event.preventDefault();
  const currency = $("currency").value;
  const budget = parseAmount($("budget-amount").value, currency);
  if (budget === null) {
    $("budget-error").textContent = amountError(currency);
    $("budget-amount").focus();
    return;
  }
  const button = event.submitter;
  button.disabled = true;
  try {
    const saved = await saveChange((latest) => {
      const oldDigits = currencyDigits(latest.currency);
      const digits = currencyDigits(currency);
      if (oldDigits === digits) return { ...latest, budget, currency };
      const factor = 10 ** (digits - oldDigits);
      const expenses = latest.expenses.map((expense) => ({ ...expense, amount: expense.amount * factor }));
      if (expenses.some((expense) => !validMinorAmount(expense.amount))) return null;
      return { ...latest, budget, currency, expenses };
    });
    if (!saved) {
      $("budget-error").textContent = "Some existing amounts cannot be shown in this currency at their entered precision.";
      return;
    }
    $("budget-dialog").close();
    render();
    announce("Budget saved");
  } catch {
    $("budget-error").textContent = "Couldn’t save your budget. Check that browser storage is available and try again.";
  } finally {
    button.disabled = false;
  }
}

async function submitExpense(event) {
  event.preventDefault();
  const button = event.submitter;
  const currency = expenseCurrency;
  const amount = parseAmount($("expense-amount").value, currency);
  const date = $("expense-date").value;
  if (amount === null) {
    $("expense-error").textContent = amountError(currency);
    $("expense-amount").focus();
    return;
  }
  if (!validDate(date, dateKey())) {
    $("expense-error").textContent = "Choose a valid date up to today.";
    $("expense-date").focus();
    return;
  }
  const editing = editingId;
  const id = editing || newId();
  const category = $("expense-category").value;
  if (!categoryById.has(category)) return;
  const note = $("expense-note").value.trim();
  button.disabled = true;
  try {
    const saved = await saveChange((latest) => {
      if (latest.currency !== currency) return null;
      const existing = latest.expenses.find((expense) => expense.id === editing);
      if (editing && !existing) return null;
      const expense = { id, amount, date, category, note, createdAt: existing?.createdAt ?? Date.now() };
      const expenses = editing
        ? latest.expenses.map((entry) => entry.id === id ? expense : entry)
        : [...latest.expenses, expense];
      return { ...latest, expenses };
    });
    if (!saved) {
      $("expense-error").textContent = "The expense or currency changed in another tab. Reopen this form and try again.";
      return;
    }
    $("expense-dialog").close();
    const hiddenEmptyAction = document.activeElement === $("empty-action");
    if (!editing) clearFilters();
    render();
    if (editing || hiddenEmptyAction) focusHistoryButton(id, "edit");
    announce(editing ? "Expense updated" : "Expense added");
  } catch {
    $("expense-error").textContent = "Couldn’t save this expense. Check that browser storage is available and try again.";
  } finally {
    button.disabled = false;
  }
}

async function deleteExpense(event) {
  event.preventDefault();
  const id = deletingId;
  const button = event.submitter;
  button.disabled = true;
  try {
    await saveChange((latest) => ({
      ...latest,
      expenses: latest.expenses.filter((expense) => expense.id !== id)
    }));
    $("delete-dialog").close();
    render();
    $("search").focus({ preventScroll: true });
    announce("Expense deleted");
  } catch {
    $("delete-description").textContent = "Couldn’t delete this expense. Check that browser storage is available and try again.";
  } finally {
    button.disabled = false;
  }
}

function csvCell(value) {
  const text = String(value);
  const safe = /^[\t\r\n]|^\s*[=+\-@]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function exportExpenses() {
  const rows = [["Date", "Label", "Category", "Amount", "Currency"]];
  for (const expense of sortedExpenses(state.expenses)) {
    rows.push([expense.date, expense.note, categoryById.get(expense.category).name, amountText(expense.amount), state.currency]);
  }
  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = makeElement("a");
  link.href = url;
  link.download = "spendduet-expenses-" + dateKey() + ".csv";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce("CSV exported");
}

function addOption(select, value, label) {
  select.add(new Option(label, value));
}

function updateNavigation(event) {
  const links = [...document.querySelectorAll(".nav a")];
  const active = links.find((link) => link.hash === location.hash) ?? links[0];
  for (const link of links) {
    const view = $(link.hash.slice(1));
    view.hidden = link !== active;
    if (link === active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const view = $(active.hash.slice(1));
  document.querySelector(".skip-link").href = active.hash;
  document.title = active.textContent + " | SpendDuet";
  if (event) {
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function syncDate() {
  const today = dateKey();
  if (lastDay !== today) {
    $("expense-date").max = today;
    render();
  }
}

state = readInitialState();
addOption($("expense-category"), "", "Choose a category");
for (const category of categories) {
  addOption($("expense-category"), category.id, category.name);
  addOption($("category-filter"), category.id, category.name);
}
for (const code of currencies) addOption($("currency"), code, code + " · " + currencyNames.of(code));

for (const button of document.querySelectorAll("[data-add]")) button.addEventListener("click", () => openExpense());
for (const button of document.querySelectorAll("[data-close]")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}
$("edit-budget").addEventListener("click", openBudget);
$("currency").addEventListener("change", () => {
  $("budget-amount").placeholder = currencyDigits($("currency").value) ? "0.00" : "0";
  $("budget-error").textContent = "";
});
$("budget-form").addEventListener("submit", submitBudget);
$("expense-form").addEventListener("submit", submitExpense);
$("delete-form").addEventListener("submit", deleteExpense);
$("search").addEventListener("input", () => renderHistory());
$("category-filter").addEventListener("change", () => renderHistory());
$("date-filter").addEventListener("change", () => renderHistory());
$("export").addEventListener("click", exportExpenses);
$("empty-action").addEventListener("click", () => {
  if (state.expenses.length) {
    clearFilters();
    renderHistory();
    $("search").focus();
  } else {
    openExpense();
  }
});
$("history-list").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const expense = state.expenses.find((entry) => entry.id === button.dataset.id);
  if (!expense) return;
  if (button.dataset.action === "edit") {
    openExpense(expense);
  } else {
    deletingId = expense.id;
    $("delete-description").textContent = expenseTitle(expense) + " · " + formatMoney(expense.amount);
    $("delete-dialog").showModal();
  }
});
window.addEventListener("hashchange", updateNavigation);
window.addEventListener("storage", (event) => {
  if ((event.key !== STORAGE_KEY && event.key !== null) || !storageAvailable) return;
  try {
    state = readState();
    render();
  } catch {
    $("storage-message").textContent = "Saved data could not be read. Export your current history before reloading.";
  }
});
window.addEventListener("focus", syncDate);
document.addEventListener("visibilitychange", () => { if (!document.hidden) syncDate(); });
setInterval(syncDate, 30_000);
updateNavigation();
render();
