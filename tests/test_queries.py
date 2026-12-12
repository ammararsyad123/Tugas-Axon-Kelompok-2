import json
from collections import Counter
from decimal import Decimal

import pytest

from jalankan_query import HERE, collect_results, mysql_compose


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
        assert Counter(map(tuple, query["rows"])) == Counter(map(tuple, expected["rows"])), query_id
