"""Inventra API domain module."""

import re
from collections import defaultdict
from decimal import Decimal


def product_key(name: str, unit: str) -> str:
    return re.sub(r"\s+", " ", name.upper()).strip() + " | " + unit.upper()


def combine_receipt_items(items) -> list[dict]:
    """Show repeated receipt lines once while retaining the original stored rows."""
    combined = {}
    for item in items:
        code = str(item.get("code") or "").strip()
        unit = item["unit"].upper()
        key = (
            ("code", code, unit) if code else ("name", product_key(item["name"], unit))
        )
        if key not in combined:
            combined[key] = dict(item)
            continue
        current = combined[key]
        current["quantity"] = str(
            Decimal(current["quantity"]) + Decimal(item["quantity"])
        )
        current["amount"] = str(Decimal(current["amount"]) + Decimal(item["amount"]))
        current["unit_price"] = str(
            Decimal(current["amount"]) / Decimal(current["quantity"])
        )
    return list(combined.values())


def public_receipt(parsed):
    receipt = {
        key: value
        for key, value in parsed.items()
        if key not in {"access_key", "store_cnpj"}
    }
    receipt["items"] = combine_receipt_items(parsed["items"])
    return receipt


def summarize_months(receipts) -> list[dict]:
    monthly = defaultdict(
        lambda: {"spend": Decimal(0), "tax": Decimal(0), "count": 0, "tax_count": 0}
    )
    for receipt in receipts:
        bucket = monthly[receipt["issued_at"][:7]]
        bucket["spend"] += Decimal(receipt["total"])
        bucket["count"] += 1
        if receipt["approx_tax"] is not None:
            bucket["tax"] += Decimal(receipt["approx_tax"])
            bucket["tax_count"] += 1
    return [
        {
            "month": month,
            **{k: str(v) if isinstance(v, Decimal) else v for k, v in data.items()},
        }
        for month, data in sorted(monthly.items(), reverse=True)
    ]
