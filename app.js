(() => {
  "use strict";

  const STORAGE_KEY = "trustlink-financials-v1";
  const CHANNELS = ["TNM Mpamba", "Airtel Money", "Bank"];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const localDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const todayDate = () => localDateKey(new Date());
  const localDateTimeValue = (date = new Date()) => {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  };
  const id = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const money = (amount) => `MK ${Math.round(Number(amount) || 0).toLocaleString("en-US")}`;
  const formatDate = (date, options = { month: "short", day: "numeric", year: "numeric" }) =>
    new Intl.DateTimeFormat("en", options).format(new Date(date));
  const formatTime = (date) => new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(date));
  const initials = (name = "") => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  const channelClass = (channel) => channel === "Airtel Money" ? "airtel" : channel === "Bank" ? "bank" : "";

  function seedState() {
    const branches = [
      { id: "branch-lilongwe", name: "Lilongwe Central", location: "Lilongwe, Malawi", opening: { "TNM Mpamba": 1250000, "Airtel Money": 840000, Bank: 3200000 } },
      { id: "branch-blantyre", name: "Blantyre City", location: "Blantyre, Malawi", opening: { "TNM Mpamba": 920000, "Airtel Money": 670000, Bank: 2800000 } },
      { id: "branch-mzuzu", name: "Mzuzu North", location: "Mzuzu, Malawi", opening: { "TNM Mpamba": 510000, "Airtel Money": 380000, Bank: 1750000 } }
    ];
    const employees = [
      { id: "employee-alex", name: "Alex Morgan", email: "alex.morgan@trustlink.test", role: "Branch Manager", branchId: branches[0].id, status: "Active" },
      { id: "employee-grace", name: "Grace Banda", email: "grace.banda@trustlink.test", role: "Cashier", branchId: branches[0].id, status: "Active" },
      { id: "employee-peter", name: "Peter Phiri", email: "peter.phiri@trustlink.test", role: "Cashier", branchId: branches[0].id, status: "Active" },
      { id: "employee-linda", name: "Linda Zulu", email: "linda.zulu@trustlink.test", role: "Branch Manager", branchId: branches[1].id, status: "Active" },
      { id: "employee-joseph", name: "Joseph Nkhoma", email: "joseph.nkhoma@trustlink.test", role: "Cashier", branchId: branches[2].id, status: "Active" }
    ];
    const now = new Date();
    const ago = (minutes) => new Date(now.getTime() - minutes * 60000).toISOString();
    const transactions = [
      { id: "tx-1", reference: "TN-104283", customer: "Chisomo Kamanga", type: "Deposit", channel: "TNM Mpamba", amount: 125000, employeeId: "employee-grace", branchId: branches[0].id, date: ago(19) },
      { id: "tx-2", reference: "AT-104282", customer: "Patrick Mbewe", type: "Withdrawal", channel: "Airtel Money", amount: 45000, employeeId: "employee-peter", branchId: branches[0].id, date: ago(48) },
      { id: "tx-3", reference: "BK-104281", customer: "Mwai Trading Co.", type: "Deposit", channel: "Bank", amount: 380000, employeeId: "employee-alex", branchId: branches[0].id, date: ago(104) },
      { id: "tx-4", reference: "TN-104280", customer: "Thoko Phiri", type: "Withdrawal", channel: "TNM Mpamba", amount: 76000, employeeId: "employee-grace", branchId: branches[0].id, date: ago(159) },
      { id: "tx-5", reference: "AT-104279", customer: "Bright Chirwa", type: "Deposit", channel: "Airtel Money", amount: 95000, employeeId: "employee-peter", branchId: branches[0].id, date: ago(226) },
      { id: "tx-6", reference: "BK-104278", customer: "Madalitso Foundation", type: "Withdrawal", channel: "Bank", amount: 210000, employeeId: "employee-alex", branchId: branches[0].id, date: ago(310) },
      { id: "tx-7", reference: "TN-104277", customer: "Tadala Banda", type: "Deposit", channel: "TNM Mpamba", amount: 65000, employeeId: "employee-grace", branchId: branches[0].id, date: ago(415) }
    ];
    return {
      branches, employees, transactions, reconciliations: [],
      activeBranchId: branches[0].id,
      audit: [
        { id: id("audit"), action: "Workspace ready", detail: "Sample branch, employee and transaction records were added.", actor: "Alex Morgan", date: ago(820) }
      ]
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return seedState();
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed.branches) || !Array.isArray(parsed.employees) || !Array.isArray(parsed.transactions)) throw new Error("Stored data is incomplete.");
      return { ...seedState(), ...parsed };
    } catch (error) {
      console.error("Could not read Trustlink data from localStorage.", error);
      return seedState();
    }
  }

  let state = loadState();
  let managementMode = "";
  const activeBranch = () => state.branches.find((branch) => branch.id === state.activeBranchId) || state.branches[0];
  const branchName = (branchId) => state.branches.find((branch) => branch.id === branchId)?.name || "Unknown branch";
  const employeeName = (employeeId) => state.employees.find((employee) => employee.id === employeeId)?.name || "Unknown employee";
  const currentBranchTransactions = () => state.transactions.filter((transaction) => transaction.branchId === activeBranch()?.id);

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save Trustlink data to localStorage.", error);
      toast("Could not save data. Check browser storage availability.");
      throw error;
    }
  }

  function logActivity(action, detail) {
    state.audit.unshift({ id: id("audit"), action, detail, actor: "Alex Morgan", date: new Date().toISOString() });
    state.audit = state.audit.slice(0, 250);
  }

  function toast(message) {
    const element = document.createElement("div");
    element.className = "toast";
    element.textContent = message;
    $("#toastRegion").append(element);
    window.setTimeout(() => element.remove(), 3200);
  }

  function renderBranchOptions() {
    const select = $("#activeBranch");
    select.innerHTML = state.branches.map((branch) => `<option value="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</option>`).join("");
    select.value = activeBranch()?.id || "";
    $("#reconBranchTag").textContent = activeBranch()?.name || "No branch";
  }

  function renderOverview() {
    const txs = currentBranchTransactions().filter((transaction) => localDateKey(new Date(transaction.date)) === todayDate());
    const deposits = txs.filter((transaction) => transaction.type === "Deposit");
    const withdrawals = txs.filter((transaction) => transaction.type === "Withdrawal");
    const sum = (items) => items.reduce((total, transaction) => total + Number(transaction.amount), 0);
    $("#depositTotal").textContent = money(sum(deposits));
    $("#withdrawalTotal").textContent = money(sum(withdrawals));
    $("#netFlow").textContent = `${sum(deposits) - sum(withdrawals) < 0 ? "−" : ""}${money(Math.abs(sum(deposits) - sum(withdrawals)))}`;
    $("#depositCount").textContent = deposits.length;
    $("#withdrawalCount").textContent = withdrawals.length;
    $("#netHint").textContent = sum(deposits) - sum(withdrawals) >= 0 ? "Positive cash flow" : "Negative cash flow";
    $("#weekdayLabel").textContent = new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date()).toUpperCase();
    $("#todayLabel").textContent = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(new Date()).toUpperCase();

    const recent = currentBranchTransactions().slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
    $("#recentTransactions").innerHTML = recent.map((transaction) => {
      const deposit = transaction.type === "Deposit";
      return `<tr><td><div class="transaction-cell"><span class="transaction-mark ${deposit ? "mark-deposit" : "mark-withdrawal"}">${deposit ? "↓" : "↑"}</span><span><span class="cell-primary">${escapeHtml(transaction.customer || "Walk-in customer")}</span><span class="cell-secondary">${escapeHtml(transaction.reference)}</span></span></div></td><td><span class="type-badge ${deposit ? "" : "withdrawal"}">${deposit ? "↓" : "↑"} ${transaction.type}</span></td><td><span class="channel-cell"><i class="channel-dot ${channelClass(transaction.channel)}"></i>${escapeHtml(transaction.channel)}</span></td><td>${escapeHtml(formatTime(transaction.date))}</td><td class="amount-cell">${money(transaction.amount)}</td></tr>`;
    }).join("");
    $("#recentEmpty").classList.toggle("hidden", recent.length > 0);
    $("#recentTransactions").closest(".table-wrap").classList.toggle("hidden", recent.length === 0);

    const byChannel = CHANNELS.map((channel) => ({ channel, total: txs.filter((transaction) => transaction.channel === channel).reduce((total, transaction) => total + Number(transaction.amount), 0) }));
    const max = Math.max(...byChannel.map((row) => row.total), 1);
    $("#channelBreakdown").innerHTML = byChannel.map((row) => `<div class="channel-row"><div class="channel-row-top"><span><i class="channel-dot ${channelClass(row.channel)}"></i> ${escapeHtml(row.channel)}</span><span>${money(row.total)}</span></div><div class="progress-track"><div class="progress-value ${channelClass(row.channel)}" style="width:${Math.max(row.total / max * 100, row.total ? 4 : 0)}%"></div></div></div>`).join("");
    $(".channel-panel .panel-heading p").textContent = `${txs.length} transaction${txs.length === 1 ? "" : "s"} recorded today`;
    const latest = state.reconciliations.filter((item) => item.branchId === activeBranch()?.id).sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    $("#reconciliationStatus").textContent = latest ? (latest.variance === 0 ? "Balanced" : latest.variance < 0 ? "Shortage" : "Overage") : "Not started";
  }

  function renderTransactions() {
    const search = $("#transactionSearch").value.trim().toLowerCase();
    const type = $("#typeFilter").value;
    const channel = $("#channelFilter").value;
    const txs = currentBranchTransactions().filter((transaction) => {
      const haystack = `${transaction.reference} ${transaction.customer} ${employeeName(transaction.employeeId)}`.toLowerCase();
      return (!search || haystack.includes(search)) && (!type || transaction.type === type) && (!channel || transaction.channel === channel);
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
    $("#transactionsTable").innerHTML = txs.map((transaction) => {
      const deposit = transaction.type === "Deposit";
      return `<tr><td><div class="transaction-cell"><span class="transaction-mark ${deposit ? "mark-deposit" : "mark-withdrawal"}">${deposit ? "↓" : "↑"}</span><span><span class="cell-primary">${escapeHtml(transaction.reference)}</span><span class="cell-secondary">${escapeHtml(transaction.customer || "Walk-in customer")}</span></span></div></td><td><span class="type-badge ${deposit ? "" : "withdrawal"}">${deposit ? "↓" : "↑"} ${transaction.type}</span></td><td><span class="channel-cell"><i class="channel-dot ${channelClass(transaction.channel)}"></i>${escapeHtml(transaction.channel)}</span></td><td>${escapeHtml(employeeName(transaction.employeeId))}</td><td>${escapeHtml(formatDate(transaction.date, { month: "short", day: "numeric" }))} · ${escapeHtml(formatTime(transaction.date))}</td><td class="align-right amount-cell">${money(transaction.amount)}</td></tr>`;
    }).join("");
    $("#transactionsEmpty").classList.toggle("hidden", txs.length > 0);
    $("#transactionsTable").closest(".table-wrap").classList.toggle("hidden", txs.length === 0);
    $("#transactionCountLabel").textContent = `Showing ${txs.length} transaction${txs.length === 1 ? "" : "s"}`;
  }

  function channelBalances(branch = activeBranch()) {
    return CHANNELS.map((channel) => {
      const transactions = state.transactions.filter((transaction) => transaction.branchId === branch?.id && transaction.channel === channel);
      const deposits = transactions.filter((transaction) => transaction.type === "Deposit").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
      const withdrawals = transactions.filter((transaction) => transaction.type === "Withdrawal").reduce((sum, transaction) => sum + Number(transaction.amount), 0);
      const opening = Number(branch?.opening?.[channel]) || 0;
      return { channel, opening, deposits, withdrawals, expected: opening + deposits - withdrawals };
    });
  }

  function renderReconciliation() {
    const balances = channelBalances();
    $("#expectedTotal").textContent = money(balances.reduce((sum, balance) => sum + balance.expected, 0));
    $("#reconTable").innerHTML = balances.map((balance) => `<tr><td><span class="channel-cell"><i class="channel-dot ${channelClass(balance.channel)}"></i>${escapeHtml(balance.channel)}</span></td><td>${money(balance.opening)}</td><td>${money(balance.deposits)}</td><td>${money(balance.withdrawals)}</td><td class="align-right amount-cell">${money(balance.expected)}</td></tr>`).join("");
    const history = state.reconciliations.filter((item) => item.branchId === activeBranch()?.id).sort((a, b) => new Date(b.date) - new Date(a.date));
    const latest = history[0];
    $("#lastReconciled").textContent = latest ? formatDate(latest.date) : "Not yet reconciled";
    $("#lastReconciledSub").textContent = latest ? `By ${latest.actor} · ${formatTime(latest.date)}` : "Complete a count to see the last check";
    $("#varianceTotal").textContent = latest ? `${latest.variance < 0 ? "−" : latest.variance > 0 ? "+" : ""}${money(Math.abs(latest.variance))}` : "—";
    $("#varianceExplanation").textContent = latest ? latest.variance === 0 ? "Balances match expected amounts" : latest.variance < 0 ? "Actual balance is below expected" : "Actual balance is above expected" : "No reconciliation recorded";
    $("#varianceTotal").style.color = latest && latest.variance !== 0 ? (latest.variance < 0 ? "#c65e5c" : "#b47d31") : "";
    $("#reconciliationHistory").innerHTML = history.map((item) => `<tr><td>${escapeHtml(formatDate(item.date))} · ${escapeHtml(formatTime(item.date))}</td><td>${escapeHtml(item.actor)}</td><td>${item.channels.length} channels</td><td><span class="status-pill" style="${item.variance === 0 ? "" : "color:#bf695b;background:#fff0ec"}">${item.variance === 0 ? "Balanced" : item.variance < 0 ? "Shortage" : "Overage"}</span></td><td class="align-right amount-cell" style="${item.variance < 0 ? "color:#c65e5c" : item.variance > 0 ? "color:#b47d31" : ""}">${item.variance < 0 ? "−" : item.variance > 0 ? "+" : ""}${money(Math.abs(item.variance))}</td></tr>`).join("");
    $("#reconHistoryEmpty").classList.toggle("hidden", history.length > 0);
    $("#reconciliationHistory").closest(".table-wrap").classList.toggle("hidden", history.length === 0);
  }

  function renderBranches() {
    $("#branchesGrid").innerHTML = state.branches.map((branch) => {
      const count = state.employees.filter((employee) => employee.branchId === branch.id && employee.status === "Active").length;
      const isActive = branch.id === state.activeBranchId;
      return `<article class="branch-card"><div class="branch-card-top"><span class="branch-symbol">▦</span><span class="branch-status">${isActive ? "Current branch" : "Active"}</span></div><h2>${escapeHtml(branch.name)}</h2><div class="branch-location">${escapeHtml(branch.location)}</div><div class="branch-card-meta"><span>TEAM MEMBERS<strong>${count}</strong></span><span>OPENING BALANCE<strong>${money(Object.values(branch.opening || {}).reduce((sum, amount) => sum + Number(amount), 0))}</strong></span></div></article>`;
    }).join("");
  }

  function renderEmployees() {
    const search = $("#employeeSearch").value.trim().toLowerCase();
    const employees = state.employees.filter((employee) => `${employee.name} ${employee.email} ${employee.role} ${branchName(employee.branchId)}`.toLowerCase().includes(search));
    $("#employeesTable").innerHTML = employees.map((employee) => `<tr><td><div class="employee-row"><span class="employee-avatar">${escapeHtml(initials(employee.name))}</span><span><span class="employee-name">${escapeHtml(employee.name)}</span><span class="employee-email">${escapeHtml(employee.email)}</span></span></div></td><td>${escapeHtml(employee.role)}</td><td>${escapeHtml(branchName(employee.branchId))}</td><td><span class="status-pill">${escapeHtml(employee.status)}</span></td><td class="align-right"><button class="row-action" data-toggle-employee="${escapeHtml(employee.id)}" aria-label="${employee.status === "Active" ? "Deactivate" : "Activate"} ${escapeHtml(employee.name)}" title="Toggle employee status">···</button></td></tr>`).join("");
    $("#employeeTotal").textContent = `${state.employees.length} employee${state.employees.length === 1 ? "" : "s"}`;
    $("#employeesEmpty").classList.toggle("hidden", employees.length > 0);
    $("#employeesTable").closest(".table-wrap").classList.toggle("hidden", employees.length === 0);
  }

  function renderAudit() {
    $("#auditCount").textContent = `${state.audit.length} recorded event${state.audit.length === 1 ? "" : "s"}`;
    $("#auditList").innerHTML = state.audit.map((entry) => `<article class="audit-item"><span class="audit-icon">${entry.action.toLowerCase().includes("transaction") ? "⇄" : entry.action.toLowerCase().includes("reconcil") ? "◷" : "⌁"}</span><div class="audit-copy"><strong>${escapeHtml(entry.action)}</strong><p>${escapeHtml(entry.detail)} · ${escapeHtml(entry.actor)}</p></div><time class="audit-time">${escapeHtml(formatDate(entry.date, { month: "short", day: "numeric" }))} · ${escapeHtml(formatTime(entry.date))}</time></article>`).join("");
    $("#auditEmpty").classList.toggle("hidden", state.audit.length > 0);
    $("#auditList").classList.toggle("hidden", state.audit.length === 0);
  }

  function render() {
    renderBranchOptions();
    renderOverview();
    renderTransactions();
    renderReconciliation();
    renderBranches();
    renderEmployees();
    renderAudit();
  }

  function showView(name) {
    $$(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${name}`));
    $$(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.view === name));
    $("#breadcrumbCurrent").textContent = ({ overview: "Overview", transactions: "Transactions", reconciliation: "Reconciliation", branches: "Branches", employees: "Employees", audit: "Audit log" })[name] || "Overview";
    $("#sidebar").classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openTransactionDialog() {
    const employees = state.employees.filter((employee) => employee.branchId === activeBranch()?.id && employee.status === "Active");
    const employeeSelect = $('#transactionForm [name="employee"]');
    employeeSelect.innerHTML = employees.map((employee) => `<option value="${escapeHtml(employee.id)}">${escapeHtml(employee.name)}</option>`).join("");
    if (!employees.length) {
      toast("Add an active employee to this branch before recording a transaction.");
      return;
    }
    const form = $("#transactionForm");
    form.reset();
    employeeSelect.value = employees[0].id;
    form.elements.datetime.value = localDateTimeValue();
    $("#transactionError").textContent = "";
    $("#transactionDialog").showModal();
  }

  function openReconciliationDialog() {
    $("#reconciliationFields").innerHTML = channelBalances().map((balance) => `<div class="recon-count"><label>${escapeHtml(balance.channel)}<small>Expected: ${money(balance.expected)}</small></label><input name="${escapeHtml(balance.channel)}" type="number" min="0" step="1" value="${balance.expected}" required aria-label="Actual ${escapeHtml(balance.channel)} balance" /></div>`).join("");
    $("#reconciliationError").textContent = "";
    $("#reconciliationDialog").showModal();
  }

  function openManagementDialog(mode, branchId = null) {
    managementMode = mode;
    const fields = $("#managementFields");
    $("#managementError").textContent = "";
    if (mode === "branch") {
      $("#managementKicker").textContent = "BRANCH SETUP";
      $("#managementTitle").textContent = "Add branch";
      $("#managementDescription").textContent = "Create a branch with its opening balances.";
      $("#managementSubmit").textContent = "Add branch";
      fields.innerHTML = `<label>Branch name<input name="name" maxlength="60" placeholder="e.g. Zomba Central" required /></label><label>Location<input name="location" maxlength="80" placeholder="City or district" required /></label>${CHANNELS.map((channel) => `<label>${escapeHtml(channel)} opening balance (MWK)<input name="opening-${escapeHtml(channel)}" type="number" min="0" step="1" value="0" required /></label>`).join("")}`;
    } else {
      $("#managementKicker").textContent = "TEAM SETUP";
      $("#managementTitle").textContent = "Add employee";
      $("#managementDescription").textContent = "Add an employee to a branch.";
      $("#managementSubmit").textContent = "Add employee";
      const branchOptions = state.branches.map((branch) => `<option value="${escapeHtml(branch.id)}" ${branch.id === (branchId || activeBranch()?.id) ? "selected" : ""}>${escapeHtml(branch.name)}</option>`).join("");
      fields.innerHTML = `<label>Full name<input name="name" maxlength="70" placeholder="e.g. John Banda" required /></label><label>Email address<input name="email" type="email" maxlength="100" placeholder="name@example.com" required /></label><label>Role<select name="role"><option>Cashier</option><option>Branch Manager</option><option>Supervisor</option></select></label><label>Branch<select name="branchId" required>${branchOptions}</select></label>`;
    }
    $("#managementForm").reset();
    if (mode === "employee") $("#managementForm").elements.branchId.value = branchId || activeBranch()?.id || "";
    $("#managementDialog").showModal();
  }

  function submitTransaction(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const amount = Number(values.get("amount"));
    const date = new Date(values.get("datetime"));
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      $("#transactionError").textContent = "Enter a whole-number amount greater than zero.";
      return;
    }
    if (Number.isNaN(date.getTime()) || date.getTime() > Date.now() + 60000) {
      $("#transactionError").textContent = "Enter a valid transaction date and time that is not in the future.";
      return;
    }
    const transaction = {
      id: id("tx"),
      reference: String(values.get("reference") || "").trim() || `TL-${Date.now().toString().slice(-8)}`,
      customer: String(values.get("customer") || "").trim() || "Walk-in customer",
      type: String(values.get("type")),
      channel: String(values.get("channel")),
      amount,
      employeeId: String(values.get("employee")),
      branchId: activeBranch().id,
      date: date.toISOString()
    };
    if (!state.employees.some((employee) => employee.id === transaction.employeeId && employee.branchId === transaction.branchId && employee.status === "Active")) {
      $("#transactionError").textContent = "Choose an active employee assigned to this branch.";
      return;
    }
    if (state.transactions.some((item) => item.branchId === transaction.branchId && item.reference.toLowerCase() === transaction.reference.toLowerCase())) {
      $("#transactionError").textContent = "This reference number already exists at this branch.";
      return;
    }
    state.transactions.unshift(transaction);
    logActivity(`${transaction.type} recorded`, `${money(amount)} via ${transaction.channel} · ${transaction.reference} · ${activeBranch().name}`);
    save();
    $("#transactionDialog").close();
    render();
    toast(`${transaction.type} recorded successfully.`);
  }

  function submitReconciliation(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const balances = channelBalances();
    const channels = balances.map((balance) => {
      const raw = formData.get(balance.channel);
      const actual = Number(raw);
      if (!Number.isSafeInteger(actual) || actual < 0) return null;
      return { channel: balance.channel, expected: balance.expected, actual, variance: actual - balance.expected };
    });
    if (channels.some((channel) => channel === null)) {
      $("#reconciliationError").textContent = "Enter a non-negative whole-number balance for every channel.";
      return;
    }
    const variance = channels.reduce((sum, channel) => sum + channel.variance, 0);
    state.reconciliations.unshift({ id: id("recon"), branchId: activeBranch().id, actor: "Alex Morgan", date: new Date().toISOString(), variance, channels });
    logActivity("Reconciliation completed", `${activeBranch().name} · ${variance === 0 ? "Balanced" : variance < 0 ? `Shortage ${money(Math.abs(variance))}` : `Overage ${money(variance)}`}`);
    save();
    $("#reconciliationDialog").close();
    render();
    toast(variance === 0 ? "Balances reconciled with no variance." : `Reconciliation saved with a ${variance < 0 ? "shortage" : "overage"} of ${money(Math.abs(variance))}.`);
  }

  function submitManagement(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (managementMode === "branch") {
      const name = String(values.get("name") || "").trim();
      const location = String(values.get("location") || "").trim();
      if (!name || !location) {
        $("#managementError").textContent = "Enter both a branch name and location.";
        return;
      }
      if (state.branches.some((branch) => branch.name.toLowerCase() === name.toLowerCase())) {
        $("#managementError").textContent = "A branch with this name already exists.";
        return;
      }
      const opening = Object.fromEntries(CHANNELS.map((channel) => {
        const amount = Number(values.get(`opening-${channel}`));
        return [channel, amount];
      }));
      if (Object.values(opening).some((amount) => !Number.isSafeInteger(amount) || amount < 0)) {
        $("#managementError").textContent = "Opening balances must be non-negative whole-number amounts.";
        return;
      }
      const branch = { id: id("branch"), name, location, opening };
      state.branches.push(branch);
      logActivity("Branch added", `${name} · ${location}`);
      save();
      $("#managementDialog").close();
      render();
      toast(`${name} added.`);
      return;
    }
    const name = String(values.get("name") || "").trim();
    const email = String(values.get("email") || "").trim();
    const branchId = String(values.get("branchId") || "");
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !state.branches.some((branch) => branch.id === branchId)) {
      $("#managementError").textContent = "Enter valid employee details and select a branch.";
      return;
    }
    if (state.employees.some((employee) => employee.email.toLowerCase() === email.toLowerCase())) {
      $("#managementError").textContent = "An employee with this email already exists.";
      return;
    }
    const employee = { id: id("employee"), name, email, role: String(values.get("role")), branchId, status: "Active" };
    state.employees.push(employee);
    logActivity("Employee added", `${name} · ${employee.role} · ${branchName(branchId)}`);
    save();
    $("#managementDialog").close();
    render();
    toast(`${name} added to ${branchName(branchId)}.`);
  }

  function exportTransactions() {
    const rows = currentBranchTransactions().slice().sort((a, b) => new Date(b.date) - new Date(a.date));
    const fields = ["reference", "type", "channel", "amount", "customer", "employee", "branch", "date"];
    const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const lines = [fields.join(","), ...rows.map((transaction) => [
      transaction.reference, transaction.type, transaction.channel, transaction.amount,
      transaction.customer, employeeName(transaction.employeeId), branchName(transaction.branchId), transaction.date
    ].map(quote).join(","))];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `trustlink-transactions-${todayDate()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast(`${rows.length} transactions exported.`);
  }

  document.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-view]");
    const viewLink = event.target.closest("[data-view-link]");
    if (nav) showView(nav.dataset.view);
    if (viewLink) showView(viewLink.dataset.viewLink);
    if (event.target.closest("[data-open-transaction]")) openTransactionDialog();
    if (event.target.closest("[data-close-dialog]")) event.target.closest("dialog").close();
    const toggle = event.target.closest("[data-toggle-employee]");
    if (toggle) {
      const employee = state.employees.find((item) => item.id === toggle.dataset.toggleEmployee);
      if (employee) {
        employee.status = employee.status === "Active" ? "Inactive" : "Active";
        logActivity(`Employee ${employee.status.toLowerCase()}`, `${employee.name} · ${branchName(employee.branchId)}`);
        save();
        render();
        toast(`${employee.name} is now ${employee.status.toLowerCase()}.`);
      }
    }
  });
  $("#activeBranch").addEventListener("change", (event) => {
    state.activeBranchId = event.target.value;
    save();
    render();
  });
  $("#mobileMenu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#transactionForm").addEventListener("submit", submitTransaction);
  $("#reconciliationForm").addEventListener("submit", submitReconciliation);
  $("#managementForm").addEventListener("submit", submitManagement);
  $("#startReconciliation").addEventListener("click", openReconciliationDialog);
  $("#addBranch").addEventListener("click", () => openManagementDialog("branch"));
  $("#addEmployee").addEventListener("click", () => openManagementDialog("employee"));
  $("#exportTransactions").addEventListener("click", exportTransactions);
  $("#transactionSearch").addEventListener("input", renderTransactions);
  $("#typeFilter").addEventListener("change", renderTransactions);
  $("#channelFilter").addEventListener("change", renderTransactions);
  $("#employeeSearch").addEventListener("input", renderEmployees);
  $("#profileButton").addEventListener("click", () => toast("Demo profile · Authentication is not enabled."));
  let installPrompt = null;
  const installButton = $("#installApp");
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installButton.hidden = true;
    toast("Trustlink Financials installed.");
  });
  installButton.addEventListener("click", async () => {
    if (!installPrompt) {
      toast("Open Chrome’s menu and choose “Install Trustlink Financials”.");
      return;
    }
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
  });
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((error) => {
        console.error("Could not register the Trustlink service worker.", error);
      });
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") $("#sidebar").classList.remove("open");
  });
  render();
})();
