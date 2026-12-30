"""
test_solver.py — Standalone verification tests for solver.py and model_builder.py.

Run independently of Flask:
    python test_solver.py
"""

import unittest

try:
    from .model_builder import get_example_factory_data, solve_factory_problem
    from .solver import StandardSimplexSolver
except ImportError:
    from model_builder import get_example_factory_data, solve_factory_problem
    from solver import StandardSimplexSolver


class TestStandardSimplex(unittest.TestCase):

    def test_standard_simplex_optimal(self):
        res = StandardSimplexSolver(
            objective=[40, 30],
            constraints=[
                {"name": "Material A", "coeffs": [1, 1], "operator": "<=", "rhs": 12},
                {"name": "Material B", "coeffs": [2, 1], "operator": "<=", "rhs": 16},
            ],
        ).solve()
        self.assertEqual(res["status"], "optimal")
        self.assertAlmostEqual(res["optimal_value"], 400.0, places=5)
        self.assertAlmostEqual(res["solution"]["x1"], 4.0, places=5)
        self.assertAlmostEqual(res["solution"]["x2"], 8.0, places=5)

    def test_tie_breaking_second_row(self):
        out = solve_factory_problem(get_example_factory_data())
        self.assertEqual(out["status"], "optimal")
        self.assertEqual(out["solver_summary"]["total_iterations"], 2)
        self.assertAlmostEqual(out["dashboard"]["max_profit"], 22.0, places=5)

    def test_unbounded(self):
        res = StandardSimplexSolver(
            objective=[2, 3],
            constraints=[
                {"name": "C1", "coeffs": [1, -1], "operator": "<=", "rhs": 4},
            ],
        ).solve()
        self.assertEqual(res["status"], "unbounded")

    def test_degenerate(self):
        res = StandardSimplexSolver(
            objective=[3, 9],
            constraints=[
                {"name": "C1", "coeffs": [1, 4], "operator": "<=", "rhs": 8},
                {"name": "C2", "coeffs": [1, 2], "operator": "<=", "rhs": 4},
            ],
        ).solve()
        self.assertEqual(res["status"], "optimal")
        self.assertAlmostEqual(res["optimal_value"], 18.0, places=5)


if __name__ == "__main__":
    unittest.main(verbosity=2)
