"""Turn coffee_survey.csv into data/coffee.json for the site.

Folder layout expected:
    coffee/
      data/            <- coffee.json is written here
      tools/
        make_json.py   <- this file
        coffee_survey.csv
Run from the "coffee" folder:  python3 tools/make_json.py
"""
import json
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent      # the tools folder
ROOT = HERE.parent                          # the coffee folder
OUT = ROOT / "data" / "coffee.json"

# look for the CSV in tools/ first, then in the project root
csv_path = next((p for p in (HERE / "coffee_survey.csv", ROOT / "coffee_survey.csv") if p.exists()), None)
if csv_path is None:
    raise SystemExit("Could not find coffee_survey.csv in the tools folder or the project folder.")

df = pd.read_csv(csv_path)
OUT.parent.mkdir(exist_ok=True)


def split(value):
    """Turn a comma-separated survey answer into a clean list."""
    if pd.isna(value):
        return []
    # this one option contains commas, so protect it before splitting
    value = value.replace("Milk, dairy alternative, or coffee creamer", "Milk")
    return [t.strip() for t in value.split(", ") if t.strip()]


def clean(value):
    return None if pd.isna(value) else value


DAIRY_NAMES = {
    "Half and half": "Half & half",
    "Flavored coffee creamer": "Flavored creamer",
    "Coffee creamer": "Creamer",
}

records = []
for _, row in df.iterrows():
    additions = split(row["additions"])
    adds = [DAIRY_NAMES.get(t, t) for t in split(row["dairy"])]
    if "Sugar or sweetener" in additions or not pd.isna(row["sweetener"]):
        adds.append("Sugar")
    if "Flavor syrup" in additions:
        adds.append("Flavor syrup")
    if "No - just black" in additions and not adds:
        adds = ["Nothing"]

    # every original column, kept under its CSV name (includes "cups")
    record = {col: clean(row[col]) for col in df.columns}
    # cleaned fields the site uses
    record.update({
        "race": clean(row["ethnicity_race"]),
        "where": split(row["where_drink"]),
        "roast": clean(row["roast_level"]),
        "drink": clean(row["favorite"]),
        "adds": sorted(set(adds)),
    })
    # drop empty fields to keep the file small (script.js restores defaults)
    records.append({k: v for k, v in record.items() if v not in (None, [])})

with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"source": "Great American Coffee Taste Test",
               "total": len(records),
               "respondents": records}, f, separators=(",", ":"))

with_cups = sum("cups" in r for r in records)
print(f"Wrote {len(records)} records to {OUT}")
print(f"{with_cups} of them have a 'cups' answer")
