from __future__ import annotations

import json
import re
import zipfile
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
WORKBOOK = ROOT / "gatiod_injury_scenario_catalogue_cross_system_v3.xlsx"
WIKI_MD = ROOT / "server" / "wiki" / "cross_system_scenarios.md"
WIKI_JSON = ROOT / "server" / "wiki" / "cross_system_scenarios.json"
SHEET_NAME = "Cross-System Scenarios"
NS = {
    "main": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}


def normalize_phrase(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", text.lower())).strip()


def column_letters(cell_ref: str) -> str:
    return re.match(r"[A-Z]+", cell_ref).group(0)


def load_shared_strings(archive: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []
    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    strings = []
    for item in root.findall("main:si", NS):
        strings.append("".join(node.text or "" for node in item.findall(".//main:t", NS)))
    return strings


def resolve_sheet_path(archive: zipfile.ZipFile, target_name: str) -> str:
    workbook = ET.fromstring(archive.read("xl/workbook.xml"))
    rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
    relation_map = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels.findall("rel:Relationship", NS)}
    for sheet in workbook.findall("main:sheets/main:sheet", NS):
        if sheet.attrib["name"] == target_name:
            target = relation_map[sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]]
            return f"xl/{target}"
    raise RuntimeError(f"Sheet not found: {target_name}")


def read_rows() -> list[dict[str, str]]:
    with zipfile.ZipFile(WORKBOOK) as archive:
        shared_strings = load_shared_strings(archive)
        sheet_path = resolve_sheet_path(archive, SHEET_NAME)
        root = ET.fromstring(archive.read(sheet_path))
    rows = []
    for row in root.findall(".//main:sheetData/main:row", NS):
        values = {}
        for cell in row.findall("main:c", NS):
            ref = cell.attrib["r"]
            letter = column_letters(ref)
            cell_type = cell.attrib.get("t")
            value_node = cell.find("main:v", NS)
            raw_value = value_node.text if value_node is not None else ""
            if cell_type == "s" and raw_value:
                values[letter] = shared_strings[int(raw_value)]
            else:
                values[letter] = raw_value
        if row.attrib["r"] == "1":
            continue
        rows.append({
            "id": values.get("A", ""),
            "scenario_type": values.get("B", ""),
            "mechanism": values.get("C", ""),
            "doctor_scenario": values.get("D", ""),
            "component_1_system": values.get("F", ""),
            "component_1_side": values.get("H", ""),
            "component_1_part": values.get("I", ""),
            "component_1_description": values.get("J", ""),
            "component_2_system": values.get("M", ""),
            "component_2_side": values.get("O", ""),
            "component_2_part": values.get("P", ""),
            "component_2_description": values.get("Q", ""),
        })
    return rows


def build_phrase_index(rows: list[dict[str, str]]) -> dict[str, object]:
    phrases = []
    pair_counts = Counter()
    for row in rows:
        systems = [row["component_1_system"], row["component_2_system"]]
        pair_counts[" + ".join(system for system in systems if system)] += 1
        for system_key, side_key, part_key, description_key in [
            ("component_1_system", "component_1_side", "component_1_part", "component_1_description"),
            ("component_2_system", "component_2_side", "component_2_part", "component_2_description"),
        ]:
            description = row[description_key].strip()
            system = row[system_key].strip().lower().replace(" ", "_")
            if not description or not system:
                continue
            phrases.append({
                "sourceScenarioId": row["id"],
                "doctorFacingScenario": row["doctor_scenario"],
                "system": system,
                "side": row[side_key].strip() or None,
                "affectedPart": row[part_key].strip() or None,
                "description": description,
                "normalizedPhrase": normalize_phrase(description),
            })
    deduped = {f'{item["system"]}:{item["normalizedPhrase"]}': item for item in phrases}
    return {
        "sourceWorkbook": WORKBOOK.name,
        "sheet": SHEET_NAME,
        "phraseCount": len(deduped),
        "phrases": sorted(deduped.values(), key=lambda item: (item["system"], item["normalizedPhrase"])),
        "systemPairs": [{"pair": pair, "count": count} for pair, count in pair_counts.most_common()],
    }


def write_outputs(index: dict[str, object]) -> None:
    lines = [
        "# Cross-System Scenarios",
        "",
        f"- Source workbook: `{index['sourceWorkbook']}`",
        f"- Source sheet: `{index['sheet']}`",
        f"- Distinct component phrases: `{index['phraseCount']}`",
        "",
        "## Common system pairings",
        "",
    ]
    for pair in index["systemPairs"][:15]:
        lines.append(f"- `{pair['pair']}`: `{pair['count']}`")
    lines.extend(["", "## Component phrase inventory", ""])
    by_system: dict[str, list] = {}
    for phrase in index["phrases"]:
        by_system.setdefault(phrase["system"], []).append(phrase)
    for system, phrases in by_system.items():
        lines.append(f"### {system}")
        lines.append("")
        for phrase in phrases[:20]:
            lines.append(f"- `{phrase['description']}`")
        lines.append("")
    WIKI_MD.write_text("\n".join(lines).rstrip() + "\n", encoding="utf8")
    WIKI_JSON.write_text(json.dumps(index, indent=2) + "\n", encoding="utf8")


def main() -> None:
    rows = read_rows()
    index = build_phrase_index(rows)
    write_outputs(index)
    print(f"Wrote {WIKI_MD}")
    print(f"Wrote {WIKI_JSON}")


if __name__ == "__main__":
    main()
