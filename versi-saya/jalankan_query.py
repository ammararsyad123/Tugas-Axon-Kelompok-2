"""Menjalankan setiap blok query di analisis.sql dan audit_query_asli.sql
pada MySQL lokal, lalu menyimpan hasilnya ke hasil_query.json dan web/data.js.

Pemakaian: python jalankan_query.py [port] [user] atau jalankan_query.py --compose.
Untuk MySQL lokal, baca password dari MYSQL_PWD bila dibutuhkan.
"""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

from buat_data_js import tulis_data_js

HERE = Path(__file__).resolve().parent
WINDOWS_MYSQL = Path(r"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe")
MYSQL_OPTIONS = ["--batch", "--raw", "--default-character-set=latin1", "classicmodels"]


def mysql_local(port, user):
    default = str(WINDOWS_MYSQL) if WINDOWS_MYSQL.is_file() else "mysql"
    mysql = os.environ.get("MYSQL_EXECUTABLE", default)
    return [mysql, "-u", user, "-h", "127.0.0.1", "-P", port, *MYSQL_OPTIONS]


def mysql_compose():
    return [
        "docker", "compose", "exec", "-T", "db", "sh", "-ec",
        'export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"; exec mysql -uroot "$@"',
        "mysql", *MYSQL_OPTIONS,
    ]


def run(mysql, sql):
    out = subprocess.run(
        [*mysql, "-e", sql], cwd=HERE.parent, timeout=60,
        capture_output=True, text=True, encoding="latin-1",
    )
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


def collect_results(mysql):
    result = {}
    for filename in ("analisis.sql", "audit_query_asli.sql", "dashboard_data.sql"):
        for qid, title, sql in blocks(filename):
            exec_sql = "\n".join(line for line in sql.splitlines() if not line.lstrip().startswith("--"))
            result[qid] = {"title": title, "sql": sql, **run(mysql, exec_sql)}
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", nargs="?", default="3306")
    parser.add_argument("user", nargs="?", default="root")
    parser.add_argument("--compose", action="store_true", help="Gunakan layanan db dari Docker Compose")
    args = parser.parse_args()

    mysql = mysql_compose() if args.compose else mysql_local(args.port, args.user)
    result = collect_results(mysql)
    for qid, query in result.items():
        print(f"{qid}: {len(query['rows'])} baris")

    (HERE / "hasil_query.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    tulis_data_js()


if __name__ == "__main__":
    main()
