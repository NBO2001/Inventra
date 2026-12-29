"""Product identity used by the optional shopping list code grouping."""

from flask import request


def group_by_code_requested() -> bool:
    return request.args.get("group_by_code") == "1"


def product_identity(group_by_code: bool) -> str:
    if not group_by_code:
        return "i.product_key"
    # Keep the receipt's name key when it has no usable item code.
    return (
        "CASE WHEN NULLIF(BTRIM(i.code), '') IS NOT NULL THEN 'CODE:' || "
        "BTRIM(i.code) || ' | ' || UPPER(i.unit) ELSE i.product_key END"
    )
