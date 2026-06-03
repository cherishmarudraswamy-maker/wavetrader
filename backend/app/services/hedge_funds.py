"""
SEC EDGAR 13F hedge fund holdings scraper.
Uses the free public SEC EDGAR REST API — no key required.
"""
import asyncio
import json
import re
import time
from typing import Any
from xml.etree import ElementTree as ET

import httpx

# SEC EDGAR requires a User-Agent with name + email per their rate-limit policy
HEADERS = {
    "User-Agent": "WaveTrader research@wavetrader.app",
    "Accept": "application/json",
}

MANAGERS: dict[str, dict[str, str]] = {
    "berkshire": {
        "name": "Berkshire Hathaway (Warren Buffett)",
        "cik": "0001067983",
        "style": "Value / Long-Term Compounding",
    },
    "pershing": {
        "name": "Pershing Square (Bill Ackman)",
        "cik": "0001336528",
        "style": "Concentrated Activist",
    },
    "tiger_global": {
        "name": "Tiger Global (Chase Coleman)",
        "cik": "0001167483",
        "style": "Growth / Tech",
    },
    "coatue": {
        "name": "Coatue Management (Philippe Laffont)",
        "cik": "0001354113",
        "style": "Tech Growth",
    },
    "druckenmiller": {
        "name": "Duquesne Family Office (Stanley Druckenmiller)",
        "cik": "0001536411",
        "style": "Macro / Concentrated",
    },
    "sequoia": {
        "name": "Sequoia Fund",
        "cik": "0000089260",
        "style": "Quality Growth",
    },
}

_cache: dict[str, tuple[float, Any]] = {}
CACHE_TTL = 3600 * 6  # 6 hours


def _cached(key: str) -> Any | None:
    if key in _cache:
        ts, data = _cache[key]
        if time.time() - ts < CACHE_TTL:
            return data
    return None


def _set_cache(key: str, data: Any) -> None:
    _cache[key] = (time.time(), data)


async def _get(client: httpx.AsyncClient, url: str) -> Any:
    resp = await client.get(url, headers=HEADERS, timeout=20)
    resp.raise_for_status()
    return resp


async def get_all_managers() -> list[dict]:
    return [
        {"id": k, **v}
        for k, v in MANAGERS.items()
    ]


async def get_latest_13f_accession(cik: str) -> str | None:
    """Return the accession number of the most recent 13F-HR filing."""
    cache_key = f"accession:{cik}"
    cached = _cached(cache_key)
    if cached:
        return cached

    url = f"https://data.sec.gov/submissions/CIK{cik}.json"
    async with httpx.AsyncClient() as client:
        try:
            resp = await _get(client, url)
            data = resp.json()
        except Exception:
            return None

    filings = data.get("filings", {}).get("recent", {})
    forms = filings.get("form", [])
    accessions = filings.get("accessionNumber", [])
    dates = filings.get("filingDate", [])

    for i, form in enumerate(forms):
        if form in ("13F-HR", "13F-HR/A"):
            accession = accessions[i]
            _set_cache(cache_key, accession)
            return accession
    return None


async def _parse_13f_xml(xml_text: str) -> list[dict]:
    """Parse the informationTable XML from a 13F filing."""
    # Strip namespace for simpler parsing
    xml_text = re.sub(r'\sxmlns[^"]*"[^"]*"', "", xml_text)
    xml_text = re.sub(r'<\?xml[^?]*\?>', "", xml_text)
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return []

    holdings = []
    for entry in root.findall(".//{*}infoTable") or root.findall(".//infoTable"):
        def txt(tag: str) -> str:
            el = entry.find(f"{{*}}{tag}") or entry.find(tag)
            return el.text.strip() if el is not None and el.text else ""

        name = txt("nameOfIssuer")
        cusip = txt("cusip")
        value = txt("value")
        shares_txt = txt("sshPrnamt")
        put_call = txt("putCall")
        investment_discretion = txt("investmentDiscretion")

        if not name or not value:
            continue

        try:
            market_value = int(value) * 1000  # SEC reports in thousands
        except ValueError:
            market_value = 0

        try:
            shares = int(shares_txt)
        except ValueError:
            shares = 0

        holdings.append({
            "name": name,
            "cusip": cusip,
            "market_value": market_value,
            "shares": shares,
            "put_call": put_call,
            "investment_discretion": investment_discretion,
        })

    return holdings


async def get_holdings(manager_id: str) -> list[dict]:
    """Fetch and return the holdings for a given manager from their latest 13F."""
    cache_key = f"holdings:{manager_id}"
    cached = _cached(cache_key)
    if cached is not None:
        return cached

    manager = MANAGERS.get(manager_id)
    if not manager:
        return []

    cik = manager["cik"]
    accession = await get_latest_13f_accession(cik)
    if not accession:
        return []

    # Fetch the filing index
    accession_clean = accession.replace("-", "")
    index_url = (
        f"https://www.sec.gov/Archives/edgar/data/"
        f"{int(cik)}/{accession_clean}/{accession}-index.json"
    )
    async with httpx.AsyncClient() as client:
        try:
            resp = await _get(client, index_url)
            index_data = resp.json()
        except Exception:
            return []

    # Find the informationTable XML document
    xml_url = None
    for doc in index_data.get("documents", []):
        if "infotable" in doc.get("name", "").lower() or doc.get("type") == "INFORMATION TABLE":
            xml_url = f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accession_clean}/{doc['name']}"
            break

    if not xml_url:
        # Fall back: look for any xml file in the filing
        for doc in index_data.get("documents", []):
            if doc.get("name", "").lower().endswith(".xml") and "primary" not in doc.get("name", "").lower():
                xml_url = f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accession_clean}/{doc['name']}"
                break

    if not xml_url:
        return []

    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(xml_url, headers=HEADERS, timeout=30)
            resp.raise_for_status()
            xml_text = resp.text
        except Exception:
            return []

    holdings = await _parse_13f_xml(xml_text)

    # Sort by market value descending, compute weights
    holdings.sort(key=lambda h: h["market_value"], reverse=True)
    total_value = sum(h["market_value"] for h in holdings)
    for h in holdings:
        h["weight_pct"] = round(h["market_value"] / total_value * 100, 2) if total_value else 0

    # Return top 50
    result = holdings[:50]
    _set_cache(cache_key, result)
    return result


async def compare_with_portfolio(manager_id: str, user_symbols: list[str]) -> dict:
    """
    Compare a hedge fund's 13F holdings with the user's portfolio symbols.
    Returns overlap, missing positions, and underweights.
    """
    holdings = await get_holdings(manager_id)
    if not holdings:
        return {"overlap": [], "missing": [], "total_hf_positions": 0}

    user_set = {s.upper() for s in user_symbols}

    # Map CUSIP → symbol is not directly available from 13F, so we use name matching
    # In a real app, you'd use a CUSIP→ticker mapping service
    # For now surface raw 13F names alongside overlap detection by name keywords
    hf_names = [h["name"].upper() for h in holdings]

    overlap = []
    missing = []

    for h in holdings:
        name_upper = h["name"].upper()
        # Simple match: if any user symbol appears in the issuer name
        matched_symbol = None
        for sym in user_set:
            if sym in name_upper or name_upper.startswith(sym + " ") or name_upper.startswith(sym + ","):
                matched_symbol = sym
                break

        if matched_symbol:
            overlap.append({**h, "user_symbol": matched_symbol})
        else:
            missing.append(h)

    return {
        "overlap": overlap[:20],
        "missing": missing[:30],
        "total_hf_positions": len(holdings),
        "overlap_count": len(overlap),
    }
