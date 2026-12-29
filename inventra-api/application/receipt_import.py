"""Prepare a receipt from uploaded HTML or a SEFAZ QR link."""

import re

from flask import current_app

from domain.receipt_parser import ReceiptParseError, parse_receipt
from infrastructure.sefaz import fetch_qr_url


def parse_receipt_source(html_bytes: bytes | None, qr_url: str, access_key: str):
    if html_bytes is not None:
        html = html_bytes.decode("utf-8", errors="replace")
    elif qr_url.strip():
        html = fetch_qr_url(qr_url)
    elif access_key.strip():
        sefaz_origin = current_app.config.get("DEFAULT_SEFAZ_ORIGIN", "").strip()
        html = fetch_qr_url(f"{sefaz_origin}{access_key.strip()}")
    else:
        raise ReceiptParseError(
            "No receipt source provided. Please upload an HTML file or provide a QR URL or access key."
        )
    parsed = parse_receipt(html)
    typed_key = re.sub(r"\D", "", access_key)
    if typed_key and typed_key != parsed["access_key"]:
        raise ReceiptParseError("The access key does not match the receipt page.")
    return parsed
