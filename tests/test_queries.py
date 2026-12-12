import json
from collections import Counter
from decimal import Decimal

import pytest

from jalankan_query import HERE, collect_results, mysql_compose, run

RANKED_AUDITS = {"A2_asli", "A2_fix", "A3_asli", "A3_fix"}


@pytest.fixture(scope="module")
def results():
    return collect_results(mysql_compose())


def test_kpi_classicmodels(results):
    facts = results["D_fakta"]["rows"]
    revenue = sum(Decimal(str(row[5])) for row in facts)
    cost = sum(Decimal(str(row[6])) for row in facts)

    assert len(facts) == 2917
    assert revenue == Decimal("9365336.43")
    assert revenue - cost == Decimal("3731511.97")
    assert len({row[0] for row in facts}) == 320
    assert len({row[2] for row in facts}) == 98
    assert len(results["D_pelanggan"]["rows"]) == 122


def test_queries_match_dashboard_snapshot(results):
    snapshot = json.loads((HERE / "hasil_query.json").read_text(encoding="utf-8"))
    assert results.keys() == snapshot.keys()
    for query_id, query in results.items():
        expected = snapshot[query_id]
        assert query["columns"] == expected["columns"], query_id
        rows = Counter(map(tuple, query["rows"]))
        baseline = Counter(map(tuple, expected["rows"]))
        if query_id in RANKED_AUDITS:
            # LIMIT 3 dapat memilih produk/pelanggan berbeda dari kelompok dengan skor seri.
            full_sql, _ = query["sql"].rsplit("\n", 1)
            candidates = Counter(map(tuple, run(mysql_compose(), full_sql)["rows"]))
            assert rows <= candidates and baseline <= candidates, query_id
            assert sorted(row[-1] for row in query["rows"]) == sorted(
                row[-1] for row in expected["rows"]
            ), query_id
        else:
            assert rows == baseline, query_id
