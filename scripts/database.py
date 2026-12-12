"""Cadangkan atau pulihkan classicmodels pada proyek Compose yang aktif."""
import argparse
import subprocess
from pathlib import Path

COMPOSE = ["docker", "compose", "exec", "-T", "db", "sh", "-ec"]
AUTH = 'export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"; '


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["backup", "restore"])
    parser.add_argument("file", type=Path)
    args = parser.parse_args()

    if args.action == "backup":
        args.file.parent.mkdir(parents=True, exist_ok=True)
        with args.file.open("xb") as output:
            try:
                subprocess.run(
                    COMPOSE + [AUTH + "exec mysqldump -uroot --single-transaction "
                               "--no-tablespaces --set-gtid-purged=OFF classicmodels"],
                    stdout=output, check=True,
                )
            except BaseException:
                output.close()
                args.file.unlink()
                raise
    else:
        with args.file.open("rb") as source:
            subprocess.run(
                COMPOSE + [AUTH + "exec mysql -uroot classicmodels"],
                stdin=source, check=True,
            )


if __name__ == "__main__":
    main()
