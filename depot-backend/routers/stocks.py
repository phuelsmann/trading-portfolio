from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlmodel import Session, select
from typing import List
from datetime import datetime, timedelta

from database import get_session, engine
from models import Stock
from services import StockService
import yfinance as yf 

router = APIRouter(
    prefix="/api/portfolio",
    tags=["stocks"]
)

@router.get("/", response_model=List[Stock])
def get_portfolio(session: Session = Depends(get_session)):
    """Liefert alle Aktienpositionen direkt aus der Datenbank."""
    statement = select(Stock)
    return session.exec(statement).all()

@router.get("/fetch/{symbol}")
def fetch_and_update_stock(symbol: str, session: Session = Depends(get_session)):
    symbol_upper = symbol.upper()
    
    # Prüfen, ob die Aktie in der DB ist
    stock_in_db = session.exec(select(Stock).where(Stock.symbol == symbol_upper)).first()
    
    if stock_in_db:
        # Weg A: Bestehende Aktie updaten
        result = StockService.update_stock_metadata(symbol_upper, session)
        if not result:
            raise HTTPException(status_code=502, detail="API Update fehlgeschlagen")
        
        # Mapping für DB-Objekt (wie dein Code oben)
        data = map_stock_to_response(result)
        data["is_in_portfolio"] = True
        return data
    else:
        # Weg B: Neue Aktie (Nur API-Vorschau)
        print(f"🔍 Fetching preview for new symbol: {symbol_upper}")
        raw_api_data = StockService.get_raw_api_data(symbol_upper)
        if not raw_api_data:
            raise HTTPException(status_code=404, detail="Symbol bei Yahoo nicht gefunden")
        
        raw_api_data["is_in_portfolio"] = False
        return raw_api_data

# Hilfsfunktion zum sauberen Mapping (vermeidet Code-Duplikate)
def map_stock_to_response(stock):
    return {
        "symbol": stock.symbol,
        "isin": stock.isin,
        "name": stock.name,
        "current_price": stock.current_price,
        "ter": stock.ter, 
        "pe_ratio": stock.pe_ratio,
        "dividend_yield": stock.dividend_yield,
        "last_dividend": stock.last_dividend,
        "next_ex_date": stock.next_ex_date,
        "dividend_interval": stock.dividend_interval,
        "recommendation": stock.recommendation,
        "equity_ratio": stock.equity_ratio,
        "target_prices": {
            "low": stock.target_low,
            "mean": stock.target_mean,
            "high": stock.target_high
        },
        "last_update": stock.last_update.strftime('%Y-%m-%d %H:%M:%S') if stock.last_update else None
    }
    
@router.get("/info/{symbol}")
def get_stock_info_from_db(symbol: str, session: Session = Depends(get_session)):
    """Holt Daten AUSSCHLIESSLICH aus der lokalen Datenbank (schnell & stabil)"""
    symbol_upper = symbol.upper()
    stock_db = session.exec(select(Stock).where(Stock.symbol == symbol_upper)).first()
    
    if not stock_db:
        # Hier geben wir eine Struktur zurück, die signalisiert: "Nicht im Portfolio"
        # Das verhindert Abstürze im Frontend
        return {"symbol": symbol_upper, "is_in_portfolio": False}

    # Wir geben das gewohnte Format zurück, aber nur mit DB-Werten
    return {
        "symbol": stock_db.symbol,
        "isin": stock_db.isin,
        "name": stock_db.name,
        "current_price": stock_db.current_price,
        "ter": stock_db.ter, # Formatierung für UI
        "pe_ratio": stock_db.pe_ratio,
        "dividend_yield": stock_db.dividend_yield,
        "last_dividend": stock_db.last_dividend,
        "next_ex_date": stock_db.next_ex_date,
        "dividend_interval": stock_db.dividend_interval,
        "recommendation": (stock_db.recommendation or "N/A").replace('_', ' ').title(),
        "equity_ratio": stock_db.equity_ratio,
        "target_prices": {
            "low": stock_db.target_low,
            "mean": stock_db.target_mean,
            "high": stock_db.target_high
        },
        "is_in_portfolio": True,
        "last_update": stock_db.last_update
    }