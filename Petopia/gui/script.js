/* PetFood Optimizer — Dynamic UI, API Bridge, and Step-by-Step Simplex Viewer */

(function () {
  "use strict";

  const state = {
    currency: "USD",
    unit: "tons",
    materials: [],
    products: [],
    lastResult: null,
    currentStepIndex: 0,
    showAllSteps: false,
  };

  const el = {
    currency: document.getElementById("input-currency"),
    unit: document.getElementById("input-unit"),
    materialsTbody: document.getElementById("materials-tbody"),
    productsTbody: document.getElementById("products-tbody"),
    recipeThead: document.getElementById("recipe-thead"),
    recipeTbody: document.getElementById("recipe-tbody"),
    globalAlert: document.getElementById("global-alert"),
    tabResults: document.getElementById("tab-results"),
    tabSteps: document.getElementById("tab-steps"),
    resultsStatusBanner: document.getElementById("results-status-banner"),
    resultsOptimalContainer: document.getElementById("results-optimal-container"),
    kpiMaxProfit: document.getElementById("kpi-max-profit"),
    kpiTotalTons: document.getElementById("kpi-total-tons"),
    kpiIterations: document.getElementById("kpi-iterations"),
    kpiIterBreakdown: document.getElementById("kpi-iter-breakdown"),
    resultsInterpretation: document.getElementById("results-interpretation"),
    resultsPlanTbody: document.getElementById("results-plan-tbody"),
    resultsUtilTbody: document.getElementById("results-util-tbody"),
    stepsCounterLabel: document.getElementById("steps-counter-label"),
    stepPills: document.getElementById("step-pills"),
    stepsContent: document.getElementById("steps-content"),
    btnPrevStep: document.getElementById("btn-prev-step"),
    btnNextStep: document.getElementById("btn-next-step"),
    btnToggleAll: document.getElementById("btn-toggle-all"),
  };

  function fmtNum(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
    const num = Number(val);
    if (Math.abs(num) < 1e-10) return "0";
    if (Math.abs(num - Math.round(num)) < 1e-6) return String(Math.round(num));
    return Number(num.toFixed(4)).toString();
  }

  function fmtCurrency(val, currency) {
    const num = Number(val);
    if (Number.isNaN(num)) return "—";
    return `${currency} ${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showAlert(message, errors = [], type = "error") {
    el.globalAlert.className = `alert alert-${type}`;
    let html = `<strong>${esc(message)}</strong>`;
    if (errors.length) {
      html += "<ul>" + errors.map((e) => `<li>${esc(e)}</li>`).join("") + "</ul>";
    }
    el.globalAlert.innerHTML = html;
    el.globalAlert.classList.remove("hidden");
  }

  function hideAlert() {
    el.globalAlert.classList.add("hidden");
  }

  function switchView(viewId) {
    document.querySelectorAll(".view-section").forEach((s) => s.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b.dataset.view === viewId;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    const target = document.getElementById(viewId);
    if (target) target.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateUnitLabels() {
    document.querySelectorAll(".unit-label").forEach((s) => (s.textContent = state.unit || "tons"));
  }

  // ==================== Render Input Tables ====================

  function renderAllInputs() {
    el.currency.value = state.currency;
    el.unit.value = state.unit;
    renderMaterialsTable();
    renderProductsTable();
    renderRecipeMatrix();
    updateUnitLabels();
  }

  function renderMaterialsTable() {
    el.materialsTbody.innerHTML = "";
    state.materials.forEach((mat, idx) => {
      const op = mat.operator || "<=";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><input type="text" class="mat-name" data-idx="${idx}" value="${esc(mat.name)}" placeholder="e.g., Corn" /></td>
        <td class="col-center">
          <span class="badge-op" title="Less than or equal to">&le;</span>
        </td>
        <td><input type="number" step="any" min="0" class="mat-avail" data-idx="${idx}" value="${mat.available}" /></td>
        <td class="col-center">
          <button type="button" class="btn-danger-sm btn-remove-mat" data-idx="${idx}" ${state.materials.length <= 1 ? "disabled" : ""}>Remove</button>
        </td>
      `;
      el.materialsTbody.appendChild(tr);
    });
  }

  function renderProductsTable() {
    el.productsTbody.innerHTML = "";
    state.products.forEach((prod, idx) => {
      const profit = (parseFloat(prod.selling_price) || 0) - (parseFloat(prod.variable_cost) || 0);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><span class="var-chip">x${idx + 1}</span></td>
        <td><strong id="obj-prod-name-${idx}">${esc(prod.name || `Product ${idx + 1}`)}</strong></td>
        <td><input type="number" step="any" min="0" class="prod-price" data-idx="${idx}" value="${prod.selling_price}" /></td>
        <td><input type="number" step="any" min="0" class="prod-cost" data-idx="${idx}" value="${prod.variable_cost}" /></td>
        <td><span class="profit-pill ${profit < 0 ? "neg" : ""}" id="profit-pill-${idx}">${fmtNum(profit)}</span></td>
      `;
      el.productsTbody.appendChild(tr);
    });
  }

  function renderRecipeMatrix() {
    const headCols = state.materials.map((m) => `<th>${esc(m.name || "Material")}</th>`).join("");
    el.recipeThead.innerHTML = `<tr><th>Var</th><th style="min-width:170px">Product Name</th>${headCols}<th class="col-center">Action</th></tr>`;
    el.recipeTbody.innerHTML = "";
    state.products.forEach((prod, pIdx) => {
      const cells = state.materials
        .map((m, mIdx) => {
          const val = prod.materials[m.name] !== undefined ? prod.materials[m.name] : 0;
          return `<td><input type="number" step="any" min="0" class="recipe-val" data-pidx="${pIdx}" data-midx="${mIdx}" value="${val}" /></td>`;
        })
        .join("");
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><span class="var-chip">x${pIdx + 1}</span></td>
        <td><input type="text" class="prod-name-recipe" data-idx="${pIdx}" value="${esc(prod.name)}" placeholder="Product name" /></td>
        ${cells}
        <td class="col-center">
          <button type="button" class="btn-danger-sm btn-remove-prod" data-idx="${pIdx}" ${state.products.length <= 1 ? "disabled" : ""}>Remove</button>
        </td>`;
      el.recipeTbody.appendChild(tr);
    });
  }

  // ==================== Input Events ====================

  el.currency.addEventListener("change", (e) => (state.currency = e.target.value));
  el.unit.addEventListener("change", (e) => {
    state.unit = e.target.value;
    updateUnitLabels();
  });

  // Theme Toggle (Light Mode is default)
  const themeBtn = document.getElementById("btn-theme-toggle");
  function applyTheme(mode) {
    const isDark = mode === "dark";
    document.body.classList.toggle("dark", isDark);
    document.body.classList.toggle("light", !isDark);
    if (themeBtn) {
      themeBtn.textContent = isDark ? "☀️" : "🌙";
      themeBtn.title = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";
      themeBtn.setAttribute("aria-label", themeBtn.title);
    }
  }
  const savedTheme = localStorage.getItem("petfood-theme") || "light";
  applyTheme(savedTheme);
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.body.classList.contains("dark") ? "light" : "dark";
      localStorage.setItem("petfood-theme", next);
      applyTheme(next);
    });
  }

  el.materialsTbody.addEventListener("input", (e) => {
    const idx = Number(e.target.dataset.idx);
    if (e.target.classList.contains("mat-name")) {
      const oldName = state.materials[idx].name;
      const newName = e.target.value;
      state.materials[idx].name = newName;
      state.products.forEach((p) => {
        const val = p.materials[oldName] !== undefined ? p.materials[oldName] : 0;
        delete p.materials[oldName];
        p.materials[newName] = val;
      });
      renderRecipeMatrix();
    } else if (e.target.classList.contains("mat-avail")) {
      state.materials[idx].available = e.target.value === "" ? "" : parseFloat(e.target.value);
    }
  });

  el.materialsTbody.addEventListener("change", (e) => {
    if (e.target.classList.contains("mat-op")) {
      state.materials[Number(e.target.dataset.idx)].operator = e.target.value;
    }
  });

  el.materialsTbody.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-remove-mat")) {
      const removed = state.materials.splice(Number(e.target.dataset.idx), 1)[0];
      state.products.forEach((p) => delete p.materials[removed.name]);
      renderMaterialsTable();
      renderRecipeMatrix();
    }
  });

  el.productsTbody.addEventListener("input", (e) => {
    const idx = Number(e.target.dataset.idx);
    const prod = state.products[idx];
    if (e.target.classList.contains("prod-name")) {
      prod.name = e.target.value;
      renderRecipeMatrix();
    } else if (e.target.classList.contains("prod-price")) {
      prod.selling_price = e.target.value === "" ? "" : parseFloat(e.target.value);
      updateProfitPill(idx);
    } else if (e.target.classList.contains("prod-cost")) {
      prod.variable_cost = e.target.value === "" ? "" : parseFloat(e.target.value);
      updateProfitPill(idx);
    }
  });

  function updateProfitPill(idx) {
    const prod = state.products[idx];
    const profit = (parseFloat(prod.selling_price) || 0) - (parseFloat(prod.variable_cost) || 0);
    const pill = document.getElementById(`profit-pill-${idx}`);
    if (pill) {
      pill.textContent = fmtNum(profit);
      pill.classList.toggle("neg", profit < 0);
    }
  }

  el.productsTbody.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-remove-prod")) {
      state.products.splice(Number(e.target.dataset.idx), 1);
      renderProductsTable();
      renderRecipeMatrix();
    }
  });

  el.recipeTbody.addEventListener("input", (e) => {
    if (e.target.classList.contains("recipe-val")) {
      const pIdx = Number(e.target.dataset.pidx);
      const mName = state.materials[Number(e.target.dataset.midx)].name;
      state.products[pIdx].materials[mName] = e.target.value === "" ? "" : parseFloat(e.target.value);
    } else if (e.target.classList.contains("prod-name-recipe")) {
      const idx = Number(e.target.dataset.idx);
      state.products[idx].name = e.target.value;
      const objLabel = document.getElementById(`obj-prod-name-${idx}`);
      if (objLabel) objLabel.textContent = e.target.value || `Product ${idx + 1}`;
    }
  });

  el.recipeTbody.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-remove-prod")) {
      state.products.splice(Number(e.target.dataset.idx), 1);
      renderProductsTable();
      renderRecipeMatrix();
    }
  });

  document.getElementById("btn-add-material").addEventListener("click", () => {
    const newName = `Material ${state.materials.length + 1}`;
    state.materials.push({ name: newName, operator: "<=", available: 50 });
    state.products.forEach((p) => (p.materials[newName] = 0));
    renderMaterialsTable();
    renderRecipeMatrix();
  });

  document.getElementById("btn-add-product").addEventListener("click", () => {
    const matObj = {};
    state.materials.forEach((m) => (matObj[m.name] = 0));
    state.products.push({
      name: `Product ${state.products.length + 1}`,
      selling_price: 0,
      variable_cost: 0,
      materials: matObj,
    });
    renderProductsTable();
    renderRecipeMatrix();
  });

  // ==================== Load Example & Reset ====================

  async function loadExampleFactory() {
    hideAlert();
    try {
      const res = await fetch("/api/example");
      if (!res.ok) throw new Error("Failed to load default example data.");
      applyFactoryData(await res.json());
    } catch (err) {
      showAlert("Could not reach the Flask backend.", [err.message]);
    }
  }

  async function loadRandomExampleFactory() {
    hideAlert();
    try {
      const res = await fetch("/api/example/random");
      if (!res.ok) throw new Error("Failed to load random example data.");
      applyFactoryData(await res.json());
    } catch (err) {
      showAlert("Could not reach the Flask backend.", [err.message]);
    }
  }

  function syncHeroProfitDisplay(data) {
    const valEl = document.getElementById("hero-profit-val");
    if (!valEl) return;
    if (!data) {
      valEl.textContent = "Not solved yet";
      return;
    }
    if (data.status === "optimal" && data.dashboard) {
      valEl.textContent = fmtCurrency(data.dashboard.max_profit, data.currency || "USD");
    } else {
      valEl.textContent = data.status === "infeasible" ? "Infeasible" : "Unbounded";
    }
  }

  function applyFactoryData(data) {
    state.lastResult = null;
    state.currentStepIndex = 0;
    state.showAllSteps = false;
    el.tabResults.disabled = true;
    el.tabSteps.disabled = true;
    el.btnToggleAll.textContent = "Show All Steps";

    state.currency = data.currency || "USD";
    state.unit = data.unit || "tons";
    state.materials = (data.materials || []).map((m) => ({ ...m, operator: "<=" }));
    state.products = (data.products || []).map((p) => ({ ...p, materials: { ...(p.materials || {}) } }));
    renderAllInputs();
    syncHeroProfitDisplay(null);
    switchView("input-view");
  }

  function resetToZero() {
    hideAlert();
    state.lastResult = null;
    state.currentStepIndex = 0;
    state.showAllSteps = false;
    state.currency = "USD";
    state.unit = "tons";
    state.materials = [
      { name: "Raw Material 1", operator: "<=", available: 0 },
    ];
    state.products = [
      {
        name: "Product 1",
        selling_price: 0,
        variable_cost: 0,
        materials: { "Raw Material 1": 0 },
      },
    ];

    // Disable Results and Steps tabs until solved again
    el.tabResults.disabled = true;
    el.tabSteps.disabled = true;
    el.btnToggleAll.textContent = "Show All Steps";

    // Reset hero overview panel counters & optimal profit
    const pEl = document.getElementById("hero-products-count");
    const mEl = document.getElementById("hero-materials-count");
    const valEl = document.getElementById("hero-profit-val");
    if (pEl) pEl.textContent = "0 products";
    if (mEl) mEl.textContent = "0 limits";
    if (valEl) valEl.textContent = "Not solved yet";

    renderAllInputs();
    if (pEl) pEl.textContent = "0 products";
    if (mEl) mEl.textContent = "0 limits";
    if (valEl) valEl.textContent = "Not solved yet";
    switchView("input-view");
  }

  document.getElementById("btn-load-example").addEventListener("click", loadRandomExampleFactory);
  document.getElementById("btn-clear").addEventListener("click", resetToZero);

  // ==================== Solve & API Call ====================

  async function runOptimization(targetView) {
    hideAlert();
    try {
      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currency: state.currency,
          unit: state.unit,
          materials: state.materials,
          products: state.products,
        }),
      });
      const data = await res.json();
      if (data.status === "validation_error") {
        showAlert(data.message || "Validation failed.", data.errors || [], "error");
        return;
      }

      state.lastResult = data;
      state.currentStepIndex = 0;
      state.showAllSteps = false;
      el.btnToggleAll.textContent = "Show All Steps";
      el.tabResults.disabled = false;
      el.tabSteps.disabled = false;

      renderResultsDashboard(data);
      renderStepsViewer();
      switchView(targetView);
    } catch (err) {
      showAlert("Unable to communicate with the Flask server.", [err.message], "error");
    }
  }

  document.getElementById("btn-solve-auto").addEventListener("click", () => runOptimization("results-view"));
  document.getElementById("btn-solve-steps").addEventListener("click", () => runOptimization("steps-view"));

  // ==================== Results Dashboard ====================

  function renderResultsDashboard(data) {
    if (data.status !== "optimal") {
      el.resultsOptimalContainer.classList.add("hidden");
      el.resultsStatusBanner.className = "alert alert-warn";
      const label = data.status === "infeasible" ? "Infeasible Problem" : "Unbounded Problem";
      el.resultsStatusBanner.innerHTML = `<strong>${esc(label)}</strong><p style="margin:6px 0 0">${esc(data.message)}</p>`;
      el.resultsStatusBanner.classList.remove("hidden");
      return;
    }

    el.resultsStatusBanner.classList.add("hidden");
    el.resultsOptimalContainer.classList.remove("hidden");

    const d = data.dashboard;
    const sum = data.solver_summary;
    const currency = data.currency || "USD";
    const unit = data.unit || "tons";

    el.kpiMaxProfit.textContent = fmtCurrency(d.max_profit, currency);
    el.kpiTotalTons.textContent = `${fmtNum(d.total_tons)} ${unit}`;
    el.kpiIterations.textContent = `${sum.total_iterations}`;
    el.kpiIterBreakdown.textContent = `Standard Simplex • ${sum.total_iterations} iteration(s)`;
    el.resultsInterpretation.textContent = d.interpretation;

    el.resultsPlanTbody.innerHTML = d.production_plan
      .map(
        (row) => `
        <tr>
          <td><span class="var-chip">${esc(row.var)}</span></td>
          <td><strong>${esc(row.product)}</strong></td>
          <td class="col-num"><strong>${fmtNum(row.quantity)} ${esc(unit)}</strong></td>
          <td class="col-num">${fmtCurrency(row.profit_per_ton, currency)}</td>
          <td class="col-num">${fmtCurrency(row.total_profit, currency)}</td>
        </tr>`
      )
      .join("");

    el.resultsUtilTbody.innerHTML = d.resource_utilization
      .map((r) => {
        const pct = Math.min(100, Math.max(0, r.utilization_pct));
        const badge = r.binding ? ' <span class="badge badge-binding">Binding</span>' : "";
        return `
          <tr>
            <td><strong>${esc(r.name)}</strong>${badge}</td>
            <td class="col-center"><code>${esc(r.operator)}</code></td>
            <td class="col-num">${fmtNum(r.available)} ${esc(unit)}</td>
            <td class="col-num">${fmtNum(r.used)} ${esc(unit)}</td>
            <td class="col-num">${fmtNum(r.remaining)} ${esc(unit)}</td>
            <td>
              <div class="util-bar-wrap">
                <div class="util-track"><div class="util-fill ${r.binding ? "binding" : ""}" style="width:${pct}%"></div></div>
                <span style="min-width:46px;text-align:right;font-weight:600">${fmtNum(r.utilization_pct)}%</span>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  // ==================== Step-by-Step Viewer ====================

  function renderStepsViewer() {
    if (!state.lastResult || !state.lastResult.steps) return;
    const steps = state.lastResult.steps;

    el.stepPills.innerHTML = steps
      .map(
        (s, idx) =>
          `<button type="button" class="step-pill ${!state.showAllSteps && idx === state.currentStepIndex ? "active" : ""}" data-step-idx="${idx}">${idx + 1}. ${esc(s.phase)}</button>`
      )
      .join("");

    if (state.showAllSteps) {
      el.stepsCounterLabel.textContent = `Showing all ${steps.length} steps`;
      el.btnPrevStep.disabled = true;
      el.btnNextStep.disabled = true;
      el.stepsContent.innerHTML = steps.map(renderSingleStepHtml).join("");
    } else {
      const idx = state.currentStepIndex;
      el.stepsCounterLabel.textContent = `Step ${idx + 1} of ${steps.length}`;
      el.btnPrevStep.disabled = idx <= 0;
      el.btnNextStep.disabled = idx >= steps.length - 1;
      el.stepsContent.innerHTML = renderSingleStepHtml(steps[idx]);
    }
  }

  function renderTableau(columns, basis, tableau, objLabel, highlight = {}) {
    const hasRatios = Array.isArray(highlight.ratios) && highlight.ratios.length > 0;
    const header = [
      "<th>Basic</th>",
      ...columns.map((c) => `<th>${esc(c)}</th>`),
      ...(hasRatios ? ["<th>Ratio (RHS / Pivot)</th>"] : []),
    ].join("");
    const rows = tableau
      .map((row, rIdx) => {
        const isObj = rIdx === tableau.length - 1;
        const label = isObj ? objLabel : basis[rIdx];
        const isLeave = !isObj && highlight.pivotRow === rIdx;
        const cells = row
          .map((val, cIdx) => {
            const cls = [];
            if (highlight.pivotCol === cIdx) cls.push("col-enter");
            if (isLeave && highlight.pivotCol === cIdx) cls.push("cell-pivot");
            return `<td class="${cls.join(" ")}">${fmtNum(val)}</td>`;
          })
          .join("");
        let ratioCell = "";
        if (hasRatios) {
          if (isObj) {
            ratioCell = `<td class="ratio-col">—</td>`;
          } else {
            const rInfo = highlight.ratios[rIdx];
            const rText = rInfo ? rInfo.display : "—";
            ratioCell = `<td class="ratio-col ${isLeave ? "ratio-min" : ""}">${esc(rText)}</td>`;
          }
        }
        return `<tr class="${isObj ? "obj-row" : isLeave ? "row-leave" : ""}"><td class="basic-col">${esc(label)}</td>${cells}${ratioCell}</tr>`;
      })
      .join("");

    return `<div class="table-wrap"><table class="simplex-table"><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function renderRowOps(ops, heading = "Row Operations") {
    if (!ops || !ops.length) return "";
    return `<div class="ops-box"><strong>${esc(heading)}:</strong><div class="ops-list">${ops
      .map((op) => `<span class="op-chip">${esc(op)}</span>`)
      .join("")}</div></div>`;
  }

  function renderSingleStepHtml(step) {
    let body = "";
    if (step.step_type === "original_model") {
      body = `
        <div class="math-block">
          <div class="math-line"><strong>${esc(step.objective)}</strong></div>
          <div class="math-line" style="margin-top:8px"><em>Subject to:</em></div>
          ${step.constraints.map((c) => `<div class="math-line">${esc(c.expression)} <span class="math-label">(${esc(c.name)})</span></div>`).join("")}
          <div class="math-line" style="margin-top:8px">${esc(step.non_negativity)}</div>
        </div>`;
    } else if (step.step_type === "standard_form") {
      const norm = (step.normalization_notes || []).length
        ? `<div class="ops-box"><strong>Negative RHS Normalization:</strong><ul>${step.normalization_notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>`
        : "";
      body = `
        ${norm}
        <div class="iter-meta">
          <span class="meta-pill">Slack (+s): ${step.slack_variables.length ? esc(step.slack_variables.join(", ")) : "None"}</span>
        </div>
        <div class="math-block">${step.equations
          .map((eq) => `<div class="math-line">${esc(eq.equation)} <span class="math-label">[Basic: <strong>${esc(eq.initial_basic)}</strong>]</span></div>`)
          .join("")}</div>
        <p class="hint"><strong>Initial basis:</strong> {${esc(step.initial_basis.join(", "))}}</p>`;
    } else if (step.step_type === "iteration") {
      body = `
        <div class="iter-meta">
          <span class="meta-pill meta-enter">Entering: ${esc(step.entering_var)}</span>
          <span class="meta-pill meta-leave">Leaving: ${esc(step.leaving_var)}</span>
          <span class="meta-pill meta-pivot">Pivot: ${fmtNum(step.pivot_element)}</span>
          ${step.is_degenerate ? '<span class="meta-pill">Degenerate Pivot</span>' : ""}
        </div>
        <div class="tableau-label">Tableau Before Pivot (with Minimum Ratio Test)</div>
        ${renderTableau(step.columns, step.basis_before, step.tableau_before, step.obj_label, { pivotRow: step.pivot_row, pivotCol: step.pivot_col, ratios: step.ratios || [] })}
        ${renderRowOps(step.row_operations, "Gauss-Jordan Pivot Operations")}
        <div class="tableau-label">Updated Tableau After Pivot</div>
        ${renderTableau(step.columns, step.basis, step.tableau, step.obj_label)}`;
    } else if (step.step_type === "final_solution") {
      const decs = Object.entries(step.decision_values || {})
        .map(([k, v]) => `<span class="meta-pill"><strong>${esc(k)}</strong> = ${fmtNum(v)}</span>`)
        .join("");
      body = `<div class="iter-meta"><span class="meta-pill meta-pivot">Optimal Z = ${fmtNum(step.optimal_value)}</span>${decs}</div><div class="tableau-label">Final Optimal Tableau</div>${renderTableau(step.columns, step.basis, step.tableau, step.obj_label)}`;
    } else {
      const beforeBlock = step.tableau_before
        ? `<div class="tableau-label">Original Tableau (Before ${esc(step.obj_label)}-Row Canonicalization)</div>${renderTableau(step.columns, step.basis_before || step.basis, step.tableau_before, step.obj_label)}`
        : "";
      const afterLabel = step.tableau_before
        ? `<div class="tableau-label">Updated Tableau (After Canonicalization)</div>`
        : "";
      body = `${beforeBlock}${renderRowOps(step.row_operations, "Canonicalization Operations")}${afterLabel}${renderTableau(step.columns, step.basis, step.tableau, step.obj_label)}`;
    }

    return `<article class="step-card"><span class="step-phase-badge">${esc(step.phase)}</span><h3>${esc(step.title)}</h3><p class="step-desc">${esc(step.description)}</p>${body}</article>`;
  }

  // ==================== Navigation ====================

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!btn.disabled) switchView(btn.dataset.view);
    });
  });

  document.getElementById("btn-back-inputs").addEventListener("click", () => switchView("input-view"));
  document.getElementById("btn-go-steps").addEventListener("click", () => switchView("steps-view"));
  document.getElementById("btn-view-steps-footer").addEventListener("click", () => switchView("steps-view"));
  document.getElementById("btn-back-results").addEventListener("click", () => switchView("results-view"));

  el.btnPrevStep.addEventListener("click", () => {
    if (state.currentStepIndex > 0) {
      state.currentStepIndex -= 1;
      renderStepsViewer();
    }
  });

  el.btnNextStep.addEventListener("click", () => {
    if (state.lastResult && state.currentStepIndex < state.lastResult.steps.length - 1) {
      state.currentStepIndex += 1;
      renderStepsViewer();
    }
  });

  el.btnToggleAll.addEventListener("click", () => {
    state.showAllSteps = !state.showAllSteps;
    el.btnToggleAll.textContent = state.showAllSteps ? "Single-Step Mode" : "Show All Steps";
    renderStepsViewer();
  });

  el.stepPills.addEventListener("click", (e) => {
    if (e.target.classList.contains("step-pill")) {
      state.showAllSteps = false;
      el.btnToggleAll.textContent = "Show All Steps";
      state.currentStepIndex = Number(e.target.dataset.stepIdx);
      renderStepsViewer();
    }
  });


  // ==================== Petopia Hero Live Counters & CTAs ====================
  function updateHeroStats() {
    const pEl = document.getElementById("hero-products-count");
    const mEl = document.getElementById("hero-materials-count");
    if (pEl) pEl.textContent = `${state.products.length} product${state.products.length === 1 ? "" : "s"}`;
    if (mEl) mEl.textContent = `${state.materials.length} limit${state.materials.length === 1 ? "" : "s"}`;
    syncHeroProfitDisplay(state.lastResult);
  }

  const _origRenderMaterials = renderMaterialsTable;
  renderMaterialsTable = function () {
    _origRenderMaterials();
    updateHeroStats();
  };

  const _origRenderProducts = renderProductsTable;
  renderProductsTable = function () {
    _origRenderProducts();
    updateHeroStats();
  };

  const _origRenderResults = renderResultsDashboard;
  renderResultsDashboard = function (data) {
    _origRenderResults(data);
    syncHeroProfitDisplay(data);
  };

  const _origSwitchView = switchView;
  switchView = function (viewId) {
    _origSwitchView(viewId);
    if (viewId === "input-view") {
      updateHeroStats();
      syncHeroProfitDisplay(state.lastResult);
    }
  };

  const heroSolveBtn = document.getElementById("btn-hero-solve");
  const heroStepsBtn = document.getElementById("btn-hero-steps");
  if (heroSolveBtn) heroSolveBtn.addEventListener("click", () => runOptimization("results-view"));
  if (heroStepsBtn) heroStepsBtn.addEventListener("click", () => runOptimization("steps-view"));

  loadExampleFactory();
})();
