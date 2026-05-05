from typing import List
from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from database import get_session
from models import StockHistory, Transaction  # Importiere dein StockHistory Modell
from sqlalchemy import func
# Importiere deine Modelle passend
# from models import StockHistory, get_session 

router = APIRouter(
    prefix="/api/stocks",
    tags=["stocks history"]
)

@router.get("/{symbol}/history")
def get_stock_history(symbol: str, session: Session = Depends(get_session)):
    # 1. Historische Kurse holen
    history = session.exec(
        select(StockHistory)
        .where(StockHistory.symbol == symbol.upper())
        .order_by(StockHistory.timestamp.asc())
    ).all()
    
    # 2. Durchschnittlichen Kaufpreis berechnen
    # Formel: Summe(Anteile * Preis) / Summe(Anteile)
    transactions = session.exec(
        select(Transaction).where(Transaction.symbol == symbol.upper())
    ).all()
    
    total_shares = sum(t.shares for t in transactions)
    avg_price = 0
    performance_percent = 0
    current_price = 0

    if total_shares > 0:
        total_cost = sum(t.shares * t.price_per_share for t in transactions)
        avg_price = total_cost / total_shares
        
        # Den aktuellsten Preis aus der Historie nehmen
        if history:
            current_price = history[-1].price
            # Formel: ((Aktueller Preis - Kaufpreis) / Kaufpreis) * 100
            performance_percent = ((current_price - avg_price) / avg_price) * 100

    return {
        "history": [{"price": h.price, "date": h.timestamp.strftime("%d.%m.")} for h in history],
        "avg_buy_price": avg_price,
        "current_price": current_price,
        "performance_percent": performance_percent
    }