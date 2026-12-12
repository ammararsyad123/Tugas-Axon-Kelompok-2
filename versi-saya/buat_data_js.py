"""Mengubah hasil_query.json menjadi web/data.js.

Kenapa .js, bukan .json? Browser melarang halaman yang dibuka dengan klik dua kali
(file://) membaca file .json lewat fetch(). File .js biasa tetap boleh dimuat
dengan <script src="data.js">, jadi web tetap jalan tanpa server.

Pemakaian:  python buat_data_js.py
(otomatis dipanggil di akhir jalankan_query.py)
"""
import json, pathlib

HERE = pathlib.Path(__file__).parent


def tulis_data_js():
    data = json.loads((HERE / "hasil_query.json").read_text(encoding="utf-8"))
    isi = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    teks = (
        "/* data.js: hasil semua query SQL (dibuat otomatis oleh buat_data_js.py).\n"
        "   Jangan diedit manual. Jalankan ulang jalankan_query.py bila data berubah.\n"
        "   Struktur: AXON_DATA[id_query] = {title, sql, columns, rows} */\n"
        f"window.AXON_DATA = {isi};\n"
    )
    (HERE / "web" / "data.js").write_text(teks, encoding="utf-8")
    print(f"web/data.js ditulis ({len(data)} query)")


if __name__ == "__main__":
    tulis_data_js()
