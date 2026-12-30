"""
app.py — Minimal Flask bridge for Petopia.

Serves the static frontend from gui/ (index.html, style.css, script.js, hero-bowl.jpg)
and delegates all mathematical work to algo/ (model_builder.py and solver.py).

Run locally:
    python app.py
Opens Petopia automatically in the default browser on a free local port.
"""

import socket
import threading
import webbrowser
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory

try:
    from .algo.model_builder import get_example_factory_data, get_random_example_factory_data, solve_factory_problem
except ImportError:
    from algo.model_builder import get_example_factory_data, get_random_example_factory_data, solve_factory_problem

BASE_DIR = Path(__file__).resolve().parent
GUI_DIR = BASE_DIR / "gui"

app = Flask(__name__, static_folder=str(GUI_DIR), static_url_path="")
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0


def _find_free_port(start_port: int = 5050, max_tries: int = 50) -> int:
    """Return the first available localhost port starting at start_port."""
    for port in range(start_port, start_port + max_tries):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            if sock.connect_ex(("127.0.0.1", port)) != 0:
                return port
    return start_port


@app.route("/")
def serve_index():
    """Serve the main HTML page."""
    return send_from_directory(GUI_DIR, "index.html")


@app.route("/api/example", methods=["GET"])
def api_example():
    """Return the illustrative pet food factory example dataset."""
    return jsonify(get_example_factory_data())



@app.route("/api/example/random", methods=["GET"])
def api_example_random():
    """Return a newly generated random pet food factory example dataset."""
    return jsonify(get_random_example_factory_data())


@app.route("/api/solve", methods=["POST"])
def api_solve():
    """
    Receive temporary factory inputs as JSON, solve via the independent
    Standard Simplex engine, and return both results and step-by-step tableaux.
    """
    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify(
            {
                "status": "validation_error",
                "errors": ["Request body must be valid JSON."],
                "message": "Invalid JSON payload.",
            }
        ), 400

    result = solve_factory_problem(payload)
    http_status = 400 if result.get("status") == "validation_error" else 200
    return jsonify(result), http_status


if __name__ == "__main__":
    port = _find_free_port(5050)
    url = f"http://127.0.0.1:{port}"
    print(f"Petopia (Lavender Edition) running at {url}")
    threading.Timer(1.0, lambda: webbrowser.open(url, new=2)).start()
    app.run(debug=False, host="127.0.0.1", port=port)
