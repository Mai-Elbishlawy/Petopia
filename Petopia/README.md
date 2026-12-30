# PetFood Optimizer

**PetFood Optimizer** is a lightweight academic Operations Research web application that applies Linear Programming (LP) and a **from-scratch Two-Phase Simplex Method** to maximize profit in dry pet food manufacturing.

It runs locally with no database or authentication, and strictly separates the pure-Python mathematical solver from Flask and the frontend.

---

## Project Structure

```text
PetFoodOptimizer/
├── solver.py           # Standalone Two-Phase Simplex algorithm (no Flask/UI dependencies)
├── model_builder.py    # Converts factory inputs into LP arrays, validates, builds dashboard
├── app.py              # Minimal Flask bridge serving the website and JSON API
├── index.html          # Main user interface
├── style.css           # Clean, responsive styling and Simplex tableaux
├── script.js           # Dynamic forms, API calls, and step-by-step viewer
├── test_solver.py      # Standalone verification tests for solver.py
├── requirements.txt    # Flask dependency
└── README.md           # Documentation & exam defense guide
```

---

## Setup & Running Locally

1. Install Flask:
   ```bash
   pip install -r requirements.txt
   ```
2. Start the web app:
   ```bash
   python app.py
   ```
   Open `http://127.0.0.1:5000` in your browser.
3. Run the solver independently (without Flask):
   ```bash
   python solver.py
   python model_builder.py
   python test_solver.py
   ```

---

## How `solver.py` Implements the Two-Phase Simplex Method

- **`_normalize_constraints()`**: Multiplies any constraint with `RHS < 0` by `-1` and flips `<=` / `>=`.
- **`_build_standard_form()`**: Adds slack (`+s`) for `<=`, subtracts surplus (`-u`) and adds artificial (`+a`) for `>=`, and adds artificial (`+a`) for `=`.
- **`solve()`**:
  - **Phase I** (when artificial variables exist): Builds `Max P = -Σa_i` (`P + Σa_i = 0`), canonicalizes `Rp ← Rp - Ri` for basic artificial variables, runs `_run_phase()`, and checks if `P* = 0` (feasible) or `P* < 0` (infeasible).
  - **Phase II**: Calls `_transition_to_phase2()` (removes artificial columns, handles any basic artificial at `0`, restores `Max Z` and canonicalizes the `Z`-row), then runs `_run_phase()` on the `Z`-row.
- **`_select_entering_column()`**: Picks the most negative coefficient in the `P` / `Z` row (stops when all entries `>= 0`). Uses Bland's rule if repeated degenerate pivots occur.
- **`_select_leaving_row()`**: Minimum Ratio Test (`RHS / a_ij` for `a_ij > 0`). If no entry is positive, reports **unbounded**.
- **`_pivot()`**: Gauss-Jordan elimination (divides pivot row by pivot element, zeroes out pivot column in all other rows) and records exact row operation formulas.
- **`_build_result()`**: Extracts optimal decision variable values, `Z*`, slack/surplus values, and flags multiple optimal solutions.
