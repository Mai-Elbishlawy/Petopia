"""Standard Simplex solver for maximization problems with <= constraints."""

import copy

TOL = 1e-9
MAX_ITER = 500


def _clean(value):
    return 0.0 if abs(value) < 1e-11 else float(value)


def _fmt(value):
    value = _clean(value)
    if abs(value - round(value)) < 1e-7:
        return str(int(round(value)))
    return f"{value:.4f}".rstrip("0").rstrip(".")

# Function to build mathematical expressions (equations of constrains ans objective funstion) 
def _expr(coefficients, names):
    terms = []
    for value, name in zip(coefficients, names):
        value = _clean(value)
        if abs(value) < TOL:
            continue
        number = "" if abs(abs(value) - 1) < 1e-7 else _fmt(abs(value))
        sign = "-" if value < 0 else "+"
        terms.append((sign, number + name))

    if not terms:
        return "0"
    first_sign, first_term = terms[0]
    result = ("-" if first_sign == "-" else "") + first_term
    for sign, term in terms[1:]:
        result += f" {sign} {term}"
    return result


class StandardSimplexSolver:
    """Solve a maximization LP using the Standard Simplex tableau method."""
    #def __init__ is the constructor in python
    #self is a reference to the current object
    #var_names ->decision variables 
    def __init__(self, objective, constraints, var_names=None):
        self.n = len(objective)
        self.c = [float(value) for value in objective]
        self.var_names = var_names or [f"x{i + 1}" for i in range(self.n)]
        self.constraints = [
            {
                "name": con.get("name", f"Constraint {i + 1}"),
                "coeffs": [float(value) for value in con["coeffs"]],
                "operator": con.get("operator", "<=").strip(),
                "rhs": float(con["rhs"]),
            }
            for i, con in enumerate(constraints)
        ]
        self.steps = []
        self.iterations = 0
        self.degenerate_pivots = 0

    def solve(self):
        self.steps = []
        self.iterations = self.degenerate_pivots = 0

        self.steps.append({
            "step_type": "original_model",
            "phase": "Model Formulation",
            "title": "Step 1: Original Mathematical Model",
            "description": "Linear Programming model built from the entered inputs.",
            "objective": f"Maximize Z = {_expr(self.c, self.var_names)}",
            "constraints": [
                {"name": con["name"],
                 "expression": f"{_expr(con['coeffs'], self.var_names)} {con['operator']} {_fmt(con['rhs'])}"}
                for con in self.constraints
            ],
            "non_negativity": ", ".join(self.var_names) + " >= 0",
        })
        # check line 107 for def bulid sf
        columns, tableau, basis, slack_columns, equations = self._build_standard_form()
        self.steps.append({
            "step_type": "standard_form",
            "phase": "Standard Form",
            "title": "Step 2: Standard / Equation Form",
            "description": "Added slack variables (+s) to convert each <= constraint into an equality.",
            "normalization_notes": [],
            "slack_variables": [columns[j] for j in slack_columns],
            "equations": equations,
            "initial_basis": [columns[j] for j in basis],
        })

        tableau.append([_clean(-value) for value in self.c] + [0.0] * (len(columns) - self.n + 1))
        self._save_step(
            "initial_tableau", "Initial Tableau", "Step 3: Initial Tableau",
            "Slack variables form the initial feasible basis for the Standard Simplex tableau.",
            tableau, columns, basis, "Z",
        )

        status = self._run_simplex(tableau, columns, basis)
        if status == "unbounded":
            message = "Unbounded problem: objective Z can increase indefinitely without violating any constraints."
        elif status != "optimal":
            message = "Iteration limit reached before optimality."
        else:
            message = "Optimal solution found."
        return self._build_result(status, message, tableau, columns, basis, status == "optimal")

    def _build_standard_form(self):
        # Add one slack variable for each constraint.
        slack_names = [f"s{i + 1}" for i in range(len(self.constraints))]
        columns = self.var_names + slack_names
        tableau, basis, equations = [], [], []

        for i, con in enumerate(self.constraints):
            slack_values = [0.0] * len(self.constraints)
            slack_values[i] = 1.0
            row = con["coeffs"] + slack_values + [con["rhs"]]
            tableau.append(row)

            slack_column = self.n + i
            basis.append(slack_column)
            equations.append({
                "name": con["name"],
                "equation": f"{_expr(row[:-1], columns)} = {_fmt(con['rhs'])}",
                "initial_basic": slack_names[i],
            })

        slack_columns = list(range(self.n, len(columns)))
        return columns, tableau, basis, slack_columns, equations

    def _run_simplex(self, tableau, columns, basis):
        number_of_rows = len(tableau) - 1
        number_of_variables = len(columns)
        consecutive_degenerate = 0

        for iteration in range(1, MAX_ITER + 1):
            entering = self._select_entering_column(
                tableau[-1], number_of_variables, consecutive_degenerate >= 5
            )
            if entering is None:
                return "optimal"

            self.iterations += 1
            leaving, ratios, minimum_ratio = self._select_leaving_row(
                tableau, basis, columns, entering, number_of_rows
            )
            if leaving is None:
                self._save_step(
                    "unbounded", f"Iteration {iteration}", f"Iteration {iteration}: Unbounded",
                    f"Entering variable {columns[entering]} has no positive entries in its column.",
                    tableau, columns, basis, "Z", entering_var=columns[entering], ratios=ratios,
                )
                return "unbounded"

            degenerate = minimum_ratio <= TOL
            self.degenerate_pivots += int(degenerate)
            consecutive_degenerate = consecutive_degenerate + 1 if degenerate else 0

            old_tableau = copy.deepcopy(tableau)
            old_basis = list(basis)
            pivot_value = tableau[leaving][entering]
            leaving_name, entering_name = columns[basis[leaving]], columns[entering]
            operations = self._pivot(tableau, leaving, entering)
            basis[leaving] = entering

            self._save_step(
                "iteration", f"Iteration {iteration}",
                f"Iteration {iteration}: {entering_name} enters, {leaving_name} leaves",
                f"Entering: {entering_name} (Z-row = {_fmt(old_tableau[-1][entering])}). "
                f"Leaving: {leaving_name} (min ratio = {_fmt(minimum_ratio)}). Pivot = {_fmt(pivot_value)}.",
                tableau, columns, basis, "Z",
                tableau_before=old_tableau,
                basis_before=[columns[j] for j in old_basis],
                entering_var=entering_name, leaving_var=leaving_name,
                pivot_row=leaving, pivot_col=entering,
                pivot_element=_clean(pivot_value), ratios=ratios,
                row_operations=operations, is_degenerate=degenerate,
            )

        return "iteration_limit"

    def _select_entering_column(self, objective_row, number_of_variables, use_bland=False):
        if use_bland:
            return next((j for j in range(number_of_variables) if objective_row[j] < -TOL), None)

        best_column, best_value = None, -TOL
        for j in range(number_of_variables):
            if objective_row[j] < best_value - TOL:
                best_column, best_value = j, objective_row[j]
        return best_column

    def _select_leaving_row(self, tableau, basis, columns, entering, number_of_rows):
        ratios, best_row, best_ratio = [], None, None
        for i in range(number_of_rows):
            coefficient = _clean(tableau[i][entering])
            rhs = max(0.0, _clean(tableau[i][-1]))

            if coefficient > TOL:
                ratio = rhs / coefficient
                ratios.append({
                    "row": i + 1, "basic_var": columns[basis[i]], "rhs": rhs,
                    "pivot_col_val": coefficient,
                    "display": f"{_fmt(rhs)} / {_fmt(coefficient)} = {_fmt(ratio)}",
                })
                if best_row is None or ratio < best_ratio - TOL:
                    best_row, best_ratio = i, ratio
                elif abs(ratio - best_ratio) <= TOL and basis[i] > basis[best_row]:
                    best_row, best_ratio = i, ratio
            else:
                ratios.append({
                    "row": i + 1, "basic_var": columns[basis[i]], "rhs": rhs,
                    "pivot_col_val": coefficient,
                    "display": f"Excluded (coeff = {_fmt(coefficient)} <= 0)",
                })
        return best_row, ratios, best_ratio

    def _pivot(self, tableau, pivot_row, pivot_column):
        operations = []
        pivot_value = tableau[pivot_row][pivot_column]
        row_count, column_count = len(tableau), len(tableau[0])

        if abs(pivot_value - 1.0) > TOL:
            tableau[pivot_row] = [_clean(v / pivot_value) for v in tableau[pivot_row]]
            operations.append(f"R{pivot_row + 1} ← R{pivot_row + 1} / {_fmt(pivot_value)}")

        for i in range(row_count):
            if i == pivot_row:
                continue
            factor = tableau[i][pivot_column]
            if abs(factor) <= TOL:
                continue

            tableau[i] = [
                _clean(tableau[i][j] - factor * tableau[pivot_row][j])
                for j in range(column_count)
            ]
            row_name = "Rz" if i == row_count - 1 else f"R{i + 1}"
            sign = "-" if factor > 0 else "+"
            multiplier = "" if abs(abs(factor) - 1) < 1e-7 else f"{_fmt(abs(factor))}·"
            operations.append(f"{row_name} ← {row_name} {sign} {multiplier}R{pivot_row + 1}")

        return operations

    def _save_step(self, step_type, phase, title, description,
                   tableau, columns, basis, objective_label, **extra):
        step = {
            "step_type": step_type, "phase": phase, "title": title,
            "description": description, "obj_label": objective_label,
            "columns": list(columns) + ["RHS"],
            "basis": [columns[j] for j in basis],
            "tableau": [[_clean(value) for value in row] for row in tableau],
        }
        step.update(extra)
        self.steps.append(step)

    def _build_result(self, status, message, tableau, columns, basis, record_final=False):
        result = {
            "status": status, "message": message,
            "optimal_value": None, "solution": None, "slack_values": {},
            "has_multiple_optima": False,
            "degenerate_pivots": self.degenerate_pivots,
            "total_iterations": self.iterations, "steps": self.steps,
        }
        if status != "optimal":
            return result

        values = {name: 0.0 for name in columns}
        for row, basic_column in enumerate(basis):
            values[columns[basic_column]] = _clean(tableau[row][-1])

        solution = {name: values.get(name, 0.0) for name in self.var_names}
        slacks = {name: value for name, value in values.items()
                  if name.startswith("s") and name[1:].isdigit()}
        optimal_value = _clean(tableau[-1][-1])
        basic_columns = set(basis)
        alternate_variables = [
            columns[j] for j in range(len(columns))
            if j not in basic_columns and abs(tableau[-1][j]) <= 1e-7
            and any(tableau[i][j] > 1e-7 for i in range(len(tableau) - 1))
        ]

        if record_final:
            summary = ", ".join(f"{name} = {_fmt(value)}" for name, value in solution.items())
            self._save_step(
                "final_solution", "Final Solution", "Step: Final Optimal Tableau & Solution",
                f"All Z-row coefficients >= 0. Optimal: {summary}, Max Z = {_fmt(optimal_value)}.",
                tableau, columns, basis, "Z",
                optimal_value=optimal_value, decision_values=solution, slack_values=slacks,
            )

        result.update({
            "optimal_value": optimal_value, "solution": solution,
            "slack_values": slacks,
            "has_multiple_optima": bool(alternate_variables),
            "alternate_optima_vars": alternate_variables,
        })
        return result
