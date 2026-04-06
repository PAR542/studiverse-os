import os
import requests
from flask import Blueprint, render_template, request
from dotenv import load_dotenv

# ===== LOAD ENV =====
load_dotenv()

API_KEY = os.getenv("API_KEY")

code = Blueprint("code", __name__, url_prefix="/code")

API_URL = "https://judge0-ce.p.rapidapi.com/submissions"

HEADERS = {
    "content-type": "application/json",
    "X-RapidAPI-Key": API_KEY,
    "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com"
}

# ===== LANGUAGE MAP =====
LANGUAGES = {
    "python": 71,
    "cpp": 54,
    "java": 62
}


@code.route("/", methods=["GET", "POST"])
def code_runner():
    output = ""

    if request.method == "POST":
        user_code = request.form.get("code")
        user_input = request.form.get("input")
        language = request.form.get("language")

        data = {
            "language_id": LANGUAGES.get(language, 71),
            "source_code": user_code,
            "stdin": user_input
        }

        try:
            res = requests.post(API_URL, json=data, headers=HEADERS)
            token = res.json().get("token")

            result = requests.get(f"{API_URL}/{token}", headers=HEADERS).json()

            output = (
                result.get("stdout")
                or result.get("stderr")
                or result.get("compile_output")
                or "No Output"
            )

        except Exception as e:
            output = f"Error: {str(e)}"

    return render_template("code.html", output=output)