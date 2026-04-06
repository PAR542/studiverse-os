import os
from flask import Blueprint, render_template, request, current_app, redirect

notes = Blueprint('notes', __name__)

@notes.route("/notes", methods=["GET", "POST"])
def notes_page():
    upload_folder = current_app.config["UPLOAD_FOLDER"]

    if request.method == "POST":
        if "file" not in request.files:
            return "No file part"

        file = request.files["file"]

        if file.filename == "":
            return "No selected file"

        filepath = os.path.join(upload_folder, file.filename)
        file.save(filepath)

        return redirect("/notes")  # refresh page

    files = os.listdir(upload_folder)

    return render_template("notes.html", files=files)