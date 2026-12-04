"""Genera src/data/i18n/{idioma}.json a partir de las traducciones oficiales.

Fuente: https://github.com/ThePandemoniumInstitute/botc-translations (game/).
Solo guarda lo que usa la app: nombre y habilidad de cada personaje, los
recordatorios y los jinxes. Volver a ejecutarlo cuando se actualicen:

    python scripts/translations.py
"""

import json
import pathlib
import urllib.request

LOCALES = ["es", "ca", "en", "fr", "de"]
SOURCE = "https://raw.githubusercontent.com/ThePandemoniumInstitute/botc-translations/main/game/{}.json"
OUT = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "i18n"

roles = json.loads((OUT.parent / "roles.json").read_text(encoding="utf-8"))
ids = [r["id"] for r in roles]

OUT.mkdir(exist_ok=True)
for locale in LOCALES:
    with urllib.request.urlopen(SOURCE.format(locale)) as response:
        data = json.load(response)
    out = {
        "roles": {
            i: [data["roles"][i]["name"], data["roles"][i]["ability"]]
            for i in ids
            if i in data["roles"]
        },
        "reminders": dict(sorted(data["reminders"].items())),
        "jinxes": dict(sorted(data["jinxes"].items())),
    }
    missing = [i for i in ids if i not in out["roles"]]
    if missing:
        print(f"{locale}: sin traducir {missing}")
    path = OUT / f"{locale}.json"
    path.write_text(
        json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(f"{path.name}: {len(out['roles'])} personajes")
