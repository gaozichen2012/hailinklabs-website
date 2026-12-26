"""Check local template downloads with Python, pypdf and LibreOffice Calc."""

import argparse
import csv
import json
import subprocess
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
DOWNLOADS = ROOT / "public/downloads"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def check_pdf_return_links():
    templates = json.loads((ROOT / "src/data/templates.json").read_text())
    slugs = [item["slug"] for item in templates]
    count = 0
    pdfs = sorted(DOWNLOADS.glob("*.pdf"))
    assert pdfs, "Missing worksheet PDFs"
    titles = set()
    for path in pdfs:
        slug, = [slug for slug in slugs if path.stem == slug or path.stem.startswith(slug + "-")]
        address = "hailinklabs.com/templates/" + slug
        name = next(t["title"][0] for t in templates if t["slug"] == slug)
        reader = PdfReader(path)
        title = reader.metadata.title
        assert title and title not in titles, (path, title)
        titles.add(title)
        assert ('A4' if path.stem.endswith('-a4') else 'US Letter') in title, path
        assert reader.root_object.get('/Lang') == 'en-US', path
        for page in reader.pages:
            annotations = [ref.get_object() for ref in page.get("/Annots", [])]
            link, = [a for a in annotations if a.get("/Subtype") == "/Link"
                     and a.get("/A", {}).get("/URI") == "https://" + address]
            left, bottom, right, top = map(float, link["/Rect"])
            assert 0 <= left <= 40 < right < float(page.mediabox.width) - 100, path
            assert 0 < bottom < 24 < top < 42, path
            assert top - bottom >= 28, path
            assert link.get("/Contents") == name + " - example and downloads", path
            assert [a.get("/A", {}).get("/URI") for a in annotations
                    if a.get("/Subtype") == "/Link"] == ["https://" + address], path
            text = page.extract_text()
            assert "Example & downloads" in text and address in text, path
            count += 1
    print(f"Checked printed return addresses and clickable footer links on {count} pages of {len(pdfs)} PDFs.")


def check_csvs():
    templates = json.loads((ROOT / "src/data/templates.json").read_text())
    for template in templates:
        for language, suffix in enumerate(["", "-zh"]):
            path = DOWNLOADS / f"{template['slug']}{suffix}.csv"
            expected = [field[language] for field in template["fields"]]
            assert path.read_bytes().startswith(b"\xef\xbb\xbf"), path
            with path.open(encoding="utf-8-sig", newline="") as stream:
                rows = list(csv.reader(stream))
            assert rows[0] == expected and len(set(expected)) == len(expected), path
            assert rows[1:] == [[""] * len(expected)] * 20, path
    print(f"Checked {len(templates) * 2} bilingual CSV downloads.")


def copy_with_inputs(source, target, values):
    """Edit only input cells on a disposable copy, keeping the shipped formulas."""
    sheet_path = "xl/worksheets/sheet1.xml"
    with ZipFile(source) as book, ZipFile(target, "w") as copy:
        sheet = ET.fromstring(book.read(sheet_path))
        for address, value in values.items():
            cell = sheet.find(f".//{NS}c[@r='{address}']")
            assert cell is not None and cell.find(NS + "f") is None, address
            old_value = cell.find(NS + "v")
            if old_value is not None:
                cell.remove(old_value)
            if value is not None:
                cell.set("t", "str" if isinstance(value, str) else "n")
                ET.SubElement(cell, NS + "v").text = str(value)
        # These copies modify the XML outside Calc. Drop cached formula results
        # so the conversion evaluates both edited rows and dependent totals.
        for cell in sheet.iter(NS + "c"):
            if cell.find(NS + "f") is not None:
                cell.attrib.pop("t", None)
                cached = cell.find(NS + "v")
                if cached is not None:
                    cell.remove(cached)
        for item in book.infolist():
            data = ET.tostring(sheet) if item.filename == sheet_path else book.read(item)
            copy.writestr(item, data)


def check_invoices(soffice, folder):
    books = sorted(DOWNLOADS.glob("repeat-customer-invoice*.xlsx"))
    assert len(books) == 2
    command = [
        soffice,
        f"-env:UserInstallation={(folder / 'profile').as_uri()}",
        "--headless",
        "--convert-to",
    ]
    subprocess.run(
        [*command, "pdf", "--outdir", folder, *books], check=True, timeout=60
    )
    scenarios = {}
    for book in books:
        pages = PdfReader(folder / (book.stem + ".pdf")).pages
        assert len(pages) == 1, book
        content = pages[0].extract_text()
        assert "Subtotal" in content and "Total" in content, book
        assert "Yellow cells" not in content, book
        example = book.stem.endswith("-example")
        assert ("DEMONSTRATION DATA" in content) == example
        base = 141.75 if example else 0
        incomplete = ["Check qty/rate", "Check line items", "Check line items"]
        cases = [
            ({}, ["", base, base]),
            ({"A22": "Service", "B22": 2}, incomplete),
            ({"D22": 45}, incomplete),
            ({"B22": 2, "D22": "typo"}, incomplete),
            ({"B22": 0, "D22": 45}, [0, base, base]),
            (
                {"B22": 1.5, "D22": 2.25, "E25": -1.25},
                [3.38, base + 3.38, base + 2.13],
            ),
            ({"E25": "typo"}, ["", base, "Check adjustment"]),
            ({"E25": None}, ["", base, base]),
        ]
        for index, (inputs, expected) in enumerate(cases):
            test_file = folder / f"{book.stem}-{index}.xlsx"
            copy_with_inputs(book, test_file, inputs)
            scenarios[test_file] = expected
    subprocess.run(
        [*command, "csv", "--outdir", folder, *scenarios], check=True, timeout=90
    )
    for test_file, expected in scenarios.items():
        with test_file.with_suffix(".csv").open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.reader(stream))
        for row, value in zip([22, 24, 26], expected):
            actual = rows[row - 1][4]
            if not isinstance(value, str):
                actual = float(actual)
            assert actual == value, (test_file.name, row, actual, value)
    print(f"Checked {len(books)} single-page invoices and {len(scenarios)} calculation scenarios.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--soffice", default="soffice", help="path to LibreOffice executable")
    args = parser.parse_args()
    check_pdf_return_links()
    check_csvs()
    with tempfile.TemporaryDirectory() as temp:
        check_invoices(args.soffice, Path(temp))
