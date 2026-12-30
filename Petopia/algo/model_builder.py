"""
model_builder.py — Converts factory inputs into an LP model, validates them,
calls StandardSimplexSolver, and formats the results dashboard.
"""

try:
    from .solver import StandardSimplexSolver
except ImportError:
    from solver import StandardSimplexSolver


import random


def get_example_factory_data():
    """Default example: max Z = 4x1 + 3x2 s.t. 2x1+x2 <= 10, x1+2x2 <= 8, x1 <= 4.
    Prices: Fish Cat Food (8, 4 -> profit 4), Chicken Dog Food (7, 4 -> profit 3).
    """
    return {
        "currency": "USD",
        "unit": "tons",
        "materials": [
            {"name": "Corn", "operator": "<=", "available": 10},
            {"name": "Poultry Meal", "operator": "<=", "available": 8},
            {"name": "Fish Meal", "operator": "<=", "available": 4},
        ],
        "products": [
            {
                "name": "Fish Cat Food",
                "selling_price": 8,
                "variable_cost": 4,
                "materials": {"Corn": 2, "Poultry Meal": 1, "Fish Meal": 1},
            },
            {
                "name": "Chicken Dog Food",
                "selling_price": 7,
                "variable_cost": 4,
                "materials": {"Corn": 1, "Poultry Meal": 2, "Fish Meal": 0},
            },
        ],
    }


def get_random_example_factory_data():
    """Generate a new random feasible pet food factory LP example."""
    mat_pool = ["Corn", "Poultry Meal", "Fish Meal", "Soybean Meal", "Rice Bran", "Beef Meal", "Wheat"]
    prod_pool = ["Fish Cat Food", "Chicken Dog Food", "Salmon Kitten Food", "Beef Adult Dog Food", "Turkey Senior Cat Food"]
    num_mats = random.choice([3, 3, 4])
    num_prods = random.choice([2, 2, 3])

    chosen_mats = mat_pool[:num_mats]
    chosen_prods = prod_pool[:num_prods]

    # Pick reasonable random recipe coefficients and a positive target mix so RHS is always feasible
    target_mix = [random.randint(1, 5) for _ in range(num_prods)]
    recipes = []
    for _ in range(num_prods):
        recipes.append({m: random.randint(1, 3) for m in chosen_mats})

    materials = []
    for m in chosen_mats:
        used = sum(recipes[j][m] * target_mix[j] for j in range(num_prods))
        avail = used + random.randint(0, 6)
        materials.append({"name": m, "operator": "<=", "available": avail})

    products = []
    for j, p_name in enumerate(chosen_prods):
        var_cost = random.randint(2, 6)
        profit = random.randint(2, 6)
        selling_price = var_cost + profit
        products.append({
            "name": p_name,
            "selling_price": selling_price,
            "variable_cost": var_cost,
            "materials": recipes[j],
        })

    return {
        "currency": "USD",
        "unit": "tons",
        "materials": materials,
        "products": products,
    }


def _nonneg_float(val, label, errors):
    if val is None or (isinstance(val, str) and val.strip() == ""):
        errors.append(f"{label} is required.")
        return 0.0
    try:
        num = float(val)
    except (TypeError, ValueError):
        errors.append(f"{label} must be a valid number.")
        return 0.0
    if num < 0:
        errors.append(f"{label} cannot be negative.")
        return 0.0
    return num


def validate_and_build_model(data):
    """Validate factory JSON and return (model_dict, errors_list)."""
    errors = []
    products = data.get("products") or []
    materials = data.get("materials") or []
    currency = str(data.get("currency", "USD")).strip() or "USD"
    unit = str(data.get("unit", "tons")).strip() or "tons"

    if not products:
        errors.append("At least one product is required.")
    if not materials:
        errors.append("At least one raw material is required.")
    if errors:
        return {}, errors

    mat_names, mat_info = [], {}
    for i, m in enumerate(materials):
        name = str(m.get("name", "")).strip()
        if not name:
            errors.append(f"Raw material #{i + 1} is missing a name.")
            continue
        if name in mat_info:
            errors.append(f"Duplicate raw material name: '{name}'.")
            continue
        op = str(m.get("operator", "<=")).strip()
        if op != "<=":
            errors.append(f"Invalid operator '{op}' for '{name}'. Only <= constraints are supported in Standard Simplex.")
            continue
        avail = _nonneg_float(m.get("available"), f"Available quantity for '{name}'", errors)
        mat_names.append(name)
        mat_info[name] = {"available": avail, "operator": op}

    var_names = [f"x{i + 1}" for i in range(len(products))]
    objective, product_meta = [], []
    recipe = {m: [] for m in mat_names}

    for i, p in enumerate(products):
        name = str(p.get("name", "")).strip() or f"Product {i + 1}"
        if not str(p.get("name", "")).strip():
            errors.append(f"Product #{i + 1} is missing a name.")
        price = _nonneg_float(p.get("selling_price"), f"Selling price for '{name}'", errors)
        cost = _nonneg_float(p.get("variable_cost"), f"Variable cost for '{name}'", errors)
        profit = price - cost
        objective.append(profit)

        p_mats = p.get("materials") or {}
        for m in mat_names:
            coeff = _nonneg_float(p_mats.get(m), f"'{m}' requirement for '{name}'", errors)
            recipe[m].append(coeff)

        product_meta.append({
            "var": var_names[i],
            "name": name,
            "profit_per_ton": profit,
        })

    if errors:
        return {}, errors

    constraints = [
        {
            "name": f"{m} availability",
            "coeffs": recipe[m],
            "operator": mat_info[m]["operator"],
            "rhs": mat_info[m]["available"],
        }
        for m in mat_names
    ]

    return {
        "objective": objective,
        "constraints": constraints,
        "var_names": var_names,
        "product_meta": product_meta,
        "mat_names": mat_names,
        "mat_info": mat_info,
        "recipe": recipe,
        "currency": currency,
        "unit": unit,
    }, []


def solve_factory_problem(data):
    """Validate inputs, solve with StandardSimplexSolver, and build dashboard output."""
    model, errors = validate_and_build_model(data)
    if errors:
        return {"status": "validation_error", "errors": errors, "message": "Please fix the input errors."}

    res = StandardSimplexSolver(model["objective"], model["constraints"], model["var_names"]).solve()

    out = {
        "status": res["status"],
        "message": res["message"],
        "currency": model["currency"],
        "unit": model["unit"],
        "solver_summary": {
            "total_iterations": res["total_iterations"],
            "has_multiple_optima": res["has_multiple_optima"],
        },
        "steps": res["steps"],
    }
    if res["status"] != "optimal":
        return out

    sol = res["solution"]
    opt_z = res["optimal_value"]
    x_vec = [sol[pm["var"]] for pm in model["product_meta"]]

    plan = [
        {
            "var": pm["var"],
            "product": pm["name"],
            "quantity": round(sol[pm["var"]], 4),
            "profit_per_ton": pm["profit_per_ton"],
            "total_profit": round(sol[pm["var"]] * pm["profit_per_ton"], 2),
        }
        for pm in model["product_meta"]
    ]

    utilization, bottlenecks = [], []
    for m in model["mat_names"]:
        avail = model["mat_info"][m]["available"]
        op = model["mat_info"][m]["operator"]
        used = sum(c * q for c, q in zip(model["recipe"][m], x_vec))
        diff = avail - used
        rem = 0.0 if abs(diff) < 1e-6 else max(0.0, diff)
        pct = (used / avail * 100.0) if avail > 0 else (100.0 if used <= 1e-6 else 0.0)
        binding = abs(diff) < 1e-4
        if binding:
            bottlenecks.append(m)
        utilization.append({
            "name": m,
            "operator": op,
            "available": round(avail, 4),
            "used": round(used, 4),
            "remaining": round(rem, 4),
            "utilization_pct": round(pct, 2),
            "binding": binding,
        })

    active = [p for p in plan if p["quantity"] > 1e-4]
    if active:
        mix = ", ".join(f"{p['quantity']:g} {model['unit']} of {p['product']}" for p in active)
        interp = (
            f"The optimal production plan recommends manufacturing {mix}, achieving a maximum "
            f"profit of {model['currency']} {opt_z:,.2f} while satisfying all raw material constraints."
        )
    else:
        interp = f"Optimal production is 0 {model['unit']} (profit = {model['currency']} {opt_z:,.2f})."

    if bottlenecks:
        interp += f" Binding resource(s) at 100% utilization: {', '.join(bottlenecks)}."

    out["dashboard"] = {
        "max_profit": round(opt_z, 2),
        "total_tons": round(sum(x_vec), 4),
        "production_plan": plan,
        "resource_utilization": utilization,
        "interpretation": interp,
    }
    return out


if __name__ == "__main__":
    result = solve_factory_problem(get_example_factory_data())
    print("Status:", result["status"])
    if result["status"] == "optimal":
        print("Max Profit:", result["dashboard"]["max_profit"])
        for row in result["dashboard"]["production_plan"]:
            print(f"  {row['var']} ({row['product']}): {row['quantity']} tons")
