import yfinance as yf
from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from typing import List
from database import get_session
from models import SavingsPlan 

router = APIRouter(
    prefix="/api/search",
    tags=["stock search"]
)

@router.get("/{query}")
async def search_stocks(query: str):
    # yfinance hat eine interne Search-Funktion
    search = yf.Search(query, max_results=5)
    results = []
    for res in search.quotes:
        results.append({
            "symbol": res['symbol'],
            "shortname": res.get('shortname') or res.get('longname'),
            "exchange": res.get('exchDisp')
        })
    return results
