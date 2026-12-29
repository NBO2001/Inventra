import os
import sqlite3
from datetime import date
from io import BytesIO
from pathlib import Path
from uuid import uuid4

import psycopg
import pytest
import zxingcpp
from PIL import Image
from psycopg import sql

from app import app, db
from domain.receipt_helpers import combine_receipt_items
from domain.receipt_parser import parse_receipt
from import_sqlite import import_sqlite
from migrate import DEFAULT_URL, migrate

SAMPLE = (
    Path(__file__).resolve().parents[2]
    / "inventra-collector"
    / "mock-pages"
    / "page-mock.html"
)


@pytest.fixture
def database_url():
    base_url = os.environ.get("TEST_DATABASE_URL", DEFAULT_URL)
    try:
        admin = psycopg.connect(base_url)
    except psycopg.OperationalError:
        pytest.skip(
            "PostgreSQL is unavailable; start it with docker compose up -d postgres"
        )
    schema = "test_" + uuid4().hex
    with admin:
        admin.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(schema)))
    test_url = psycopg.conninfo.make_conninfo(
        base_url, options=f"-c search_path={schema}"
    )
    try:
        migrate(test_url)
        yield test_url
    finally:
        with psycopg.connect(base_url) as cleanup:
            cleanup.execute(
                sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(schema))
            )


@pytest.fixture
def client(database_url):
    previous = dict(app.config)
    app.config.update(TESTING=True, DATABASE_URL=database_url)
    try:
        yield app.test_client()
    finally:
        app.config.update(previous)


def test_migrations_are_idempotent(database_url):
    migrate(database_url)
    with psycopg.connect(database_url) as conn:
        assert conn.execute("SELECT COUNT(*) FROM schema_migrations").fetchone()[0] == 1
        assert conn.execute("SELECT share_mode FROM settings").fetchone()[0] == "ask"


def test_sqlite_import_preserves_receipts_and_is_repeatable(database_url, tmp_path):
    source = tmp_path / "receipts.sqlite3"
    with sqlite3.connect(source) as old:
        old.executescript("""
            CREATE TABLE settings (id INTEGER, share_mode TEXT);
            INSERT INTO settings VALUES (1, 'always');
            CREATE TABLE receipts (id INTEGER, key_hash TEXT, store TEXT,
                store_cnpj TEXT, issued_at TEXT, total TEXT, discount TEXT,
                approx_tax TEXT, shared INTEGER, created_at TEXT);
            INSERT INTO receipts VALUES (7, 'hash', 'Market', NULL, '2026-01-01',
                '10.00', '0', '1.00', 1, '2026-01-01 12:00:00');
            CREATE TABLE items (id INTEGER, receipt_id INTEGER, name TEXT,
                product_key TEXT, code TEXT, quantity TEXT, unit TEXT,
                unit_price TEXT, amount TEXT);
            INSERT INTO items VALUES (3, 7, 'Rice', 'RICE | UN', NULL,
                '1', 'UN', '10.00', '10.00');
            CREATE TABLE dismissed_suggestions (product_key TEXT, last_bought TEXT);
            INSERT INTO dismissed_suggestions VALUES ('RICE | UN', '2026-01-01');
        """)
    assert import_sqlite(source, database_url) == 1
    assert import_sqlite(source, database_url) == 0
    with psycopg.connect(database_url) as conn:
        assert conn.execute("SELECT COUNT(*) FROM receipts").fetchone()[0] == 1
        assert conn.execute("SELECT COUNT(*) FROM items").fetchone()[0] == 1
        assert conn.execute("SELECT share_mode FROM settings").fetchone()[0] == "always"
        assert (
            conn.execute("SELECT last_bought FROM dismissed_suggestions").fetchone()[0]
            == "2026-01-01"
        )


def upload(client, share="no"):
    return client.post(
        "/api/receipts",
        data={
            "receipt_html": (BytesIO(SAMPLE.read_bytes()), "receipt.html"),
            "share": share,
        },
    )


def test_parser_reads_sample_without_raw_private_data():
    receipt = parse_receipt(SAMPLE.read_text())
    assert len(receipt["items"]) == 7
    assert len(receipt["access_key"]) == 44
    assert receipt["approx_tax"] is not None
    assert receipt["total"] is not None


def test_repeated_receipt_code_combines_quantity_and_amount():
    lines = [
        {
            "name": "CHEIRO VERDE UN MISTO",
            "code": "22968",
            "unit": "UN",
            "quantity": "1",
            "unit_price": "4.29",
            "amount": "4.29",
        }
        for _ in range(4)
    ]
    lines.append(
        {
            "name": "OUTRO ITEM",
            "code": "22969",
            "unit": "UN",
            "quantity": "1",
            "unit_price": "2.00",
            "amount": "2.00",
        }
    )
    combined = combine_receipt_items(lines)
    assert len(combined) == 2
    assert combined[0]["name"] == "CHEIRO VERDE UN MISTO"
    assert combined[0]["quantity"] == "4"
    assert combined[0]["amount"] == "17.16"
    assert combined[0]["unit_price"] == "4.29"
    assert len(lines) == 5


def test_failed_qr_photo_is_saved_with_diagnostics(tmp_path):
    previous = dict(app.config)
    app.config.update(TESTING=True, QR_DEBUG_DIR=str(tmp_path / "qr-debug"))
    photo = b"\xff\xd8\xff" + b"a" * 1_100_000
    try:
        response = app.test_client().post(
            "/api/qr-debug",
            data={
                "image": (BytesIO(photo), "photo.jpg"),
                "reason": "qr_not_found",
                "attempts": '[{"width":1200,"height":900,"found":false,"rotation":"counterclockwise"}]',
            },
        )
        assert response.status_code == 201
        report_id = response.json["id"]
        directory = tmp_path / "qr-debug"
        assert (directory / f"{report_id}.jpg").read_bytes() == photo
        assert (
            '"reason": "qr_not_found"' in (directory / f"{report_id}.json").read_text()
        )
        assert not list(tmp_path.glob("*.jpg"))
    finally:
        app.config.update(previous)


def synthetic_qr_photo(value: str, rotate=False) -> BytesIO:
    barcode = zxingcpp.create_barcode(value, zxingcpp.BarcodeFormat.QRCode)
    image = Image.fromarray(barcode.to_image(scale=6)).convert("RGB")
    if rotate:
        image = image.rotate(90, expand=True)
    photo = BytesIO()
    image.save(photo, format="JPEG", quality=92)
    photo.seek(0)
    return photo


def test_backend_decodes_generated_sefaz_qr_photos(tmp_path):
    previous = dict(app.config)
    app.config.update(TESTING=True, QR_DEBUG_DIR=str(tmp_path / "qr-debug"))
    try:
        client = app.test_client()
        for value in (
            "https://sistemas.sefaz.am.gov.br/nfceweb/consultarNFCe.jsp?p=FAKE-TEST",
            "sistemas.sefaz.am.gov.br/nfceweb/consultarNFCe.jsp?p=FAKE-TEST",
        ):
            response = client.post(
                "/api/qr/decode",
                data={"image": (synthetic_qr_photo(value, rotate=True), "qr.jpg")},
            )
            assert response.status_code == 200
            assert response.json["url"].startswith("https://sistemas.sefaz.am.gov.br/")
        assert not (tmp_path / "qr-debug").exists()
    finally:
        app.config.update(previous)


def test_backend_rejects_unrelated_or_missing_qr_and_saves_failures(tmp_path):
    previous = dict(app.config)
    app.config.update(TESTING=True, QR_DEBUG_DIR=str(tmp_path / "qr-debug"))
    try:
        client = app.test_client()
        unrelated = client.post(
            "/api/qr/decode",
            data={"image": (synthetic_qr_photo("https://example.com/other"), "qr.jpg")},
        )
        assert unrelated.status_code == 422
        assert unrelated.json["reason"] == "unsupported_qr_url"

        blank = BytesIO()
        Image.new("RGB", (400, 400), "white").save(blank, format="PNG")
        blank.seek(0)
        missing = client.post("/api/qr/decode", data={"image": (blank, "blank.png")})
        assert missing.status_code == 422
        assert missing.json["reason"] == "qr_not_found"
        directory = tmp_path / "qr-debug"
        assert (directory / f"{unrelated.json['id']}.jpg").exists()
        assert (directory / f"{missing.json['id']}.png").exists()
    finally:
        app.config.update(previous)


def test_import_dashboard_duplicate_and_withdrawal(client):
    preview = client.post(
        "/api/receipts/preview",
        data={"receipt_html": (BytesIO(SAMPLE.read_bytes()), "receipt.html")},
    )
    assert preview.status_code == 200
    assert "access_key" not in preview.json["receipt"]
    assert "store_cnpj" not in preview.json["receipt"]
    assert len(preview.json["receipt"]["items"]) == 5
    milk = next(
        item for item in preview.json["receipt"]["items"] if item["code"] == "23951"
    )
    assert milk["quantity"] == "3"
    assert milk["amount"] == "20.37"

    created = upload(client, "yes")
    assert created.status_code == 201
    assert created.json["item_count"] == 5
    assert upload(client).status_code == 409

    dashboard = client.get("/api/dashboard").json
    assert dashboard["receipts"][0]["item_count"] == 5
    assert len(dashboard["months"]) == 1
    assert dashboard["months"][0]["count"] == 1
    assert dashboard["months"][0]["tax_count"] == 1
    assert len(client.get("/api/prices").json["observations"]) == 7

    receipt_id = created.json["id"]
    detail = client.get(f"/api/receipts/{receipt_id}").json
    assert len(detail["items"]) == 5
    assert (
        next(item for item in detail["items"] if item["code"] == "23951")["amount"]
        == "20.37"
    )
    assert (
        client.post(
            f"/api/receipts/{receipt_id}/sharing", json={"shared": False}
        ).status_code
        == 200
    )
    assert client.get("/api/prices").json["observations"] == []
    assert client.get("/api/dashboard").json["months"][0]["count"] == 1


def test_access_key_only_previews_and_saves_receipt(client, monkeypatch):
    key = parse_receipt(SAMPLE.read_text())["access_key"]
    urls = []

    def fetch(url):
        urls.append(url)
        return SAMPLE.read_text()

    monkeypatch.setattr("application.receipt_import.fetch_qr_url", fetch)
    preview = client.post("/api/receipts/preview", data={"access_key": key})
    assert preview.status_code == 200
    assert "access_key" not in preview.json["receipt"]
    assert urls == [app.config["DEFAULT_SEFAZ_ORIGIN"] + key]

    created = client.post("/api/receipts", data={"access_key": key, "share": "no"})
    assert created.status_code == 201
    assert len(urls) == 2


def test_delete_receipt_removes_items_shared_prices_and_allows_reimport(client):
    created = upload(client, "yes")
    assert created.status_code == 201
    receipt_id = created.json["id"]
    public_product = client.get("/api/public/products").json["products"][0]
    assert (
        client.get(f"/api/public/products/{public_product['slug']}").status_code == 200
    )

    deleted = client.delete(f"/api/receipts/{receipt_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/receipts/{receipt_id}").status_code == 404
    assert client.delete(f"/api/receipts/{receipt_id}").status_code == 404
    assert client.get("/api/dashboard").json["receipts"] == []
    assert client.get("/api/dashboard").json["months"] == []
    assert client.get("/api/products").json["products"] == []
    assert client.get("/api/prices").json["observations"] == []
    assert (
        client.get(f"/api/public/products/{public_product['slug']}").status_code == 404
    )
    with app.app_context():
        assert (
            db().execute("SELECT COUNT(*) AS count FROM items").fetchone()["count"] == 0
        )
    assert upload(client).status_code == 201


def test_delete_receipt_keeps_other_receipt_and_shared_observations(client):
    first_id = upload(client, "yes").json["id"]
    with app.app_context():
        connection = db()
        second_id = connection.execute(
            """INSERT INTO receipts (key_hash, store, issued_at, total, discount, shared)
            VALUES (%s, %s, %s, %s, %s, %s) RETURNING id""",
            ("another-key", "Outro mercado", "2026-01-02", "8.00", "0", 1),
        ).fetchone()["id"]
        connection.execute(
            """INSERT INTO items (receipt_id, name, product_key, quantity, unit, unit_price, amount)
            VALUES (%s, %s, %s, %s, %s, %s, %s)""",
            (second_id, "Arroz", "ARROZ | UN", "1", "UN", "8.00", "8.00"),
        )
        connection.commit()

    assert client.delete(f"/api/receipts/{first_id}").status_code == 204
    assert client.get(f"/api/receipts/{second_id}").status_code == 200
    assert [row["id"] for row in client.get("/api/dashboard").json["receipts"]] == [
        second_id
    ]
    assert [row["store"] for row in client.get("/api/prices").json["observations"]] == [
        "Outro mercado"
    ]


def test_delete_receipt_scopes_dismissal_cleanup_to_raw_and_grouped_keys(client):
    with app.app_context():
        connection = db()
        receipt_ids = []
        for index, (name, code, unit) in enumerate(
            (
                ("Arroz", " 123 ", "un"),
                ("Arroz branco", "123", "UN"),
                ("Feijao", "456", "UN"),
            )
        ):
            receipt_id = connection.execute(
                """INSERT INTO receipts (key_hash, store, issued_at, total, discount)
                VALUES (%s, 'Mercado', '2026-01-01', '8.00', '0') RETURNING id""",
                (f"dismissal-{index}",),
            ).fetchone()["id"]
            receipt_ids.append(receipt_id)
            connection.execute(
                """INSERT INTO items (receipt_id, name, product_key, code, quantity, unit, unit_price, amount)
                VALUES (%s, %s, %s, %s, '1', %s, '8.00', '8.00')""",
                (receipt_id, name, f"{name.upper()} | UN", code, unit),
            )
        connection.commit()

    for key, grouped in (
        ("CODE:123 | UN", True),
        ("ARROZ | UN", False),
        ("CODE:456 | UN", True),
    ):
        assert (
            client.post(
                "/api/replenishment/dismiss",
                json={
                    "product_key": key,
                    "group_by_code": grouped,
                },
            ).status_code
            == 200
        )

    # A pre-existing unrelated orphan must not be swept up by this deletion.
    with app.app_context():
        db().execute(
            "INSERT INTO dismissed_suggestions VALUES ('UNRELATED | UN', '2026-01-01')"
        )
        db().commit()

    def dismissed_keys():
        with app.app_context():
            return {
                row["product_key"]
                for row in db().execute("SELECT product_key FROM dismissed_suggestions")
            }

    assert client.delete(f"/api/receipts/{receipt_ids[2]}").status_code == 204
    assert dismissed_keys() == {"CODE:123 | UN", "ARROZ | UN", "UNRELATED | UN"}
    # The grouped identity still exists under another receipt/name.
    assert client.delete(f"/api/receipts/{receipt_ids[0]}").status_code == 204
    assert dismissed_keys() == {"CODE:123 | UN", "UNRELATED | UN"}
    assert client.delete(f"/api/receipts/{receipt_ids[1]}").status_code == 204
    assert dismissed_keys() == {"UNRELATED | UN"}


def test_trip_split_respects_store_limit_and_quantities(client):
    first = upload(client, "yes")
    assert first.status_code == 201
    products = client.get("/api/products").json["products"][:2]
    assert len(products) == 2
    keys = [row["product_key"] for row in products]

    with app.app_context():
        connection = db()
        for store, prices in (
            ("Mercado A", ("1.00", "100.00")),
            ("Mercado B", ("100.00", "1.00")),
        ):
            cursor = connection.execute(
                """INSERT INTO receipts
                (key_hash, store, issued_at, total, discount, shared)
                VALUES (%s, %s, %s, '101', '0', 0) RETURNING id""",
                (f"synthetic-{store}", store, date.today().isoformat()),
            )
            receipt_id = cursor.fetchone()["id"]
            for row, price in zip(products, prices):
                connection.execute(
                    """INSERT INTO items
                    (receipt_id, name, product_key, quantity, unit, unit_price, amount)
                    VALUES (%s, %s, %s, '1', %s, %s, %s)""",
                    (
                        receipt_id,
                        row["name"],
                        row["product_key"],
                        row["unit"],
                        price,
                        price,
                    ),
                )
        connection.commit()

    one = client.post("/api/plan", json={"products": keys, "max_stores": 1}).json[
        "plan"
    ]
    two = client.post("/api/plan", json={"products": keys, "max_stores": 2}).json[
        "plan"
    ]
    assert one["coverage"] == 2
    assert two["coverage"] == 2
    assert len(two["stores"]) == 2
    assert float(two["total"]) < float(one["total"])
    doubled = client.post(
        "/api/plan",
        json={"products": keys, "max_stores": 2, "quantities": {keys[0]: "2"}},
    ).json["plan"]
    assert float(doubled["total"]) > float(two["total"])
    assert (
        client.post(
            "/api/plan",
            json={"products": keys, "max_stores": 2, "quantities": {keys[0]: "0"}},
        ).status_code
        == 400
    )


def test_code_grouping_deduplicates_list_and_compares_prices(client):
    with app.app_context():
        connection = db()
        for index, (store, name, code, unit, price) in enumerate(
            (
                ("Mercado A", "Arroz Branco 1kg", "12345", "UN", "10.00"),
                ("Mercado B", "Arroz Bco 1kg", "12345", "UN", "8.00"),
                ("Mercado A", "Feijao", None, "UN", "6.00"),
                ("Mercado B", "Feijao", None, "UN", "5.00"),
                ("Mercado A", "Arroz a granel", "12345", "KG", "7.00"),
            )
        ):
            receipt_id = connection.execute(
                """INSERT INTO receipts
                (key_hash, store, issued_at, total, discount, shared)
                VALUES (%s, %s, %s, %s, '0', 0) RETURNING id""",
                (f"group-test-{index}", store, date.today().isoformat(), price),
            ).fetchone()["id"]
            connection.execute(
                """INSERT INTO items
                (receipt_id, name, product_key, code, quantity, unit, unit_price, amount)
                VALUES (%s, %s, %s, %s, '1', %s, %s, %s)""",
                (
                    receipt_id,
                    name,
                    f"{name.upper()} | {unit}",
                    code,
                    unit,
                    price,
                    price,
                ),
            )
        connection.commit()

    original = client.get("/api/products").json["products"]
    grouped = client.get("/api/products?group_by_code=1").json["products"]
    assert len(original) == 4
    assert len(grouped) == 3
    rice = next(
        item for item in grouped if item["code"] == "12345" and item["unit"] == "UN"
    )
    assert rice["product_key"] == "CODE:12345 | UN"
    assert (
        next(item for item in grouped if item["name"] == "Feijao")["product_key"]
        == "FEIJAO | UN"
    )

    result = client.post(
        "/api/plan",
        json={
            "products": [rice["product_key"]],
            "group_by_code": True,
            "max_stores": 1,
            "quantities": {rice["product_key"]: "2"},
        },
    )
    assert result.status_code == 200
    assert result.json["plan"]["coverage"] == 1
    assert result.json["plan"]["count"] == 1
    assert result.json["plan"]["total"] == "16.00"
    assert "Mercado B" in result.json["plan"]["stores"]


def test_public_product_pages_follow_sharing_choice(client):
    created = upload(client, "yes")
    products = client.get("/api/public/products").json["products"]
    assert products
    slug = products[0]["slug"]
    detail = client.get(f"/api/public/products/{slug}")
    assert detail.status_code == 200
    assert detail.json["product"]["observations"]
    assert "receipt_id" not in str(detail.json)
    assert "access_key" not in str(detail.json)

    client.post(f"/api/receipts/{created.json['id']}/sharing", json={"shared": False})
    assert client.get(f"/api/public/products/{slug}").status_code == 404
