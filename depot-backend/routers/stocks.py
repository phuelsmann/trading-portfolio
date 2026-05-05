from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from typing import List
from database import get_session
from models import Stock
import yfinance as yf
from fastapi import HTTPException
from datetime import datetime


router = APIRouter(
    prefix="/api/portfolio",
    tags=["stocks"]
)

@router.get("/", response_model=List[Stock])
def get_portfolio(session: Session = Depends(get_session)):
    """Retrieves all stock positions currently held in the portfolio."""
    statement = select(Stock)
    results = session.exec(statement).all()
    return results

@router.get("/info/{symbol}")
def get_stock_info(symbol: str):
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info

        interval = info.get('dividendRate') 

        # Ex-Dividenden Datum (ist ein Timestamp)
        ex_date_timestamp = info.get('exDividendDate')
        ex_date_str = "N/A"
        
        if ex_date_timestamp:
            ex_date_str = datetime.fromtimestamp(ex_date_timestamp).strftime('%d.%m.%Y')
        
        # TER ist spezifisch für ETFs (fundFamily / trailingAnnualDividendYield)
        # Yahoo Finance liefert TER oft unter 'fees.total_expense_ratio' oder 'annualReportExpenseRatio'
        ter = info.get('annualReportExpenseRatio') or info.get('fees.total_expense_ratio', 0)
        
        # Dividenden-Informationen
        dividend_yield = info.get('dividendYield', 0) # Als Dezimalzahl, z.B. 0.02 für 2%
        last_dividend = info.get('lastDividendValue', 0)
        
        return {
            "symbol": symbol.upper(),
            "ter": ter if ter else 0, # In Prozent umrechnen
            "interval": round(interval/last_dividend) if interval and last_dividend else "N/A",
            "next_date": ex_date_str,
            "dividend_yield": dividend_yield if dividend_yield else 0, # In Prozent
            "last_dividend": last_dividend,
            "long_name": info.get('longName', 'N/A')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))