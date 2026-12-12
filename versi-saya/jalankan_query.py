"""Menjalankan setiap blok query di analisis.sql dan audit_query_asli.sql
pada MySQL lokal, lalu menyimpan hasilnya ke hasil_query.json dan web/data.js.

Pemakaian:  python jalankan_query.py [port] [user]
(default port 3306, user root; password diminta lewat prompt MySQL bila perlu)
"""
import json, re, subprocess, sys, pathlib

HERE = pathlib.Path(__file__).parent
MYSQL = r"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
PORT = sys.argv[1] if len(sys.argv) > 1 else "3306"
USER = sys.argv[2] if len(sys.argv) > 2 else "root"


def run(sql):
    out = subprocess.run(
        [MYSQL, "-u", USER, "-h", "127.0.0.1", "-P", PORT, "classicmodels",
         "--batch", "--raw", "--default-character-set=latin1", "-e", sql],
        capture_output=True, text=True, encoding="latin-1")
    if out.returncode:
        raise RuntimeError(out.stderr)
    lines = out.stdout.rstrip("\n").split("\n")
    cols = lines[0].split("\t")
    rows = []
    for ln in lines[1:]:
        r = []
        for v in ln.split("\t"):
            if v == "NULL":
                r.append(None)
            else:
                try:
                    r.append(int(v))
                except ValueError:
                    try:
                        r.append(float(v))
                    except ValueError:
                        r.append(v)
        rows.append(r)
    return {"columns": cols, "rows": rows}


def blocks(path):
    text = (HERE / path).read_text(encoding="utf-8")
    parts = re.split(r"^-- @@(\S+) (.*)$", text, flags=re.M)
    for i in range(1, len(parts), 3):
        qid, title, body = parts[i], parts[i + 1].strip(), parts[i + 2]
        sql = body.strip()
        yield qid, title, sql


result = {}
for f in ["analisis.sql", "audit_query_asli.sql", "dashboard_data.sql"]:
    if not (HERE / f).exists():
        continue
    for qid, title, sql in blocks(f):
        exec_sql = "\n".join(l for l in sql.splitlines() if not l.lstrip().startswith("--"))
        result[qid] = {"title": title, "sql": sql, **run(exec_sql)}
        print(f"{qid}: {len(result[qid]['rows'])} baris")

(HERE / "hasil_query.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")

# Tulis ulang web/data.js supaya web memakai hasil terbaru
from buat_data_js import tulis_data_js
tulis_data_js()
