import os
from flask import Flask, send_from_directory
from dotenv import load_dotenv

# ===== LOAD ENV =====
load_dotenv()

# ===== INIT APP =====
app = Flask(__name__)

# ===== CONFIG =====
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "data", "uploads")

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ===== IMPORT ROUTES =====
from routes.main import main
from routes.notes import notes
from routes.code import code

# ===== REGISTER BLUEPRINTS =====
app.register_blueprint(main)
app.register_blueprint(notes)
app.register_blueprint(code)

# ===== SERVE FILES =====
@app.route("/uploads/<filename>")
def uploaded_file(filename):
    return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

# ===== RUN =====
if __name__ == "__main__":
    app.run(debug=True)

