"""Build the offline quiz from its template, assets and question bank."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent
def read(name):
    return (root / name).read_text(encoding="utf-8-sig")

def main():
    page = read("template.html")
    bank = read("bank.json")
    json.loads(bank)
    if "</script" in bank.lower() or "<script" in bank.lower():
        raise ValueError("Unexpected script tag in bank.json")
    for key, name in [("CSS", "style.css"), ("ART", "art.svg"), ("ICONS", "icons.js"),
                      ("JS", "app.js"), ("DATA", "bank.json")]:
        placeholder = "@@" + key + "@@"
        if page.count(placeholder) != 1:
            raise ValueError(placeholder)
        page = page.replace(placeholder, read(name))
    if page.lower().count("</script>") != 2:
        raise ValueError("Unexpected script structure")
    (root / "index.html").write_bytes(page.replace("\n", "\r\n").encode("utf-8"))

if __name__ == "__main__":
    main()
