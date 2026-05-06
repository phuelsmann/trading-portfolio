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

        # Basis-Daten
        isin = ticker.isin
        ex_date_timestamp = info.get('exDividendDate')
        ex_date_str = datetime.fromtimestamp(ex_date_timestamp).strftime('%d.%m.%Y') if ex_date_timestamp else "N/A"
        
        # Dividenden & TER
        interval_val = info.get('dividendRate')
        last_div = info.get('lastDividendValue', 0)
        ter = info.get('annualReportExpenseRatio') or info.get('fees.total_expense_ratio', 0)

        # NEU: Fundamentaldaten & Analysten
        # KGV (Forward P/E ist meist aussagekräftiger)
        pe_ratio = info.get('forwardPE') or info.get('trailingPE', 0)
        
        # Kursziele
        target_low = info.get('targetLowPrice', 0)
        target_mean = info.get('targetMeanPrice', 0)
        target_high = info.get('targetHighPrice', 0)

        # Empfehlungen (Zusammenfassung der Trends)
        # Liefert meist: 'buy', 'strong_buy', 'hold', etc.
        recommendation = info.get('recommendationKey', 'N/A').replace('_', ' ').title()

        # Eigenkapitalquote berechnen (Equity / Total Assets)
        # Das erfordert einen zusätzlichen API-Aufruf der Bilanz
        equity_ratio = 0
        try:
            balance = ticker.balance_sheet
            if not balance.empty:
                total_assets = balance.loc['Total Assets'].iloc[0]
                stockholders_equity = balance.loc['Stockholders Equity'].iloc[0]
                equity_ratio = (stockholders_equity / total_assets) * 100
        except:
            equity_ratio = 0 # Falls keine Bilanzdaten vorhanden (z.B. bei ETFs)

        return {
            "symbol": symbol.upper(),
            "isin": isin if isin else "N/A",
            "long_name": info.get('longName', 'N/A'),
            "ter": ter if ter else 0,
            "interval": round(interval_val/last_div) if interval_val and last_div else "N/A",
            "next_date": ex_date_str,
            "dividend_yield": (info.get('dividendYield', 0)),
            "last_dividend": last_div,
            # NEUE WERTE
            "pe_ratio": pe_ratio,
            "equity_ratio": equity_ratio,
            "recommendation": recommendation,
            "target_prices": {
                "low": target_low,
                "mean": target_mean,
                "high": target_high
            },
            "current_price": info.get('currentPrice') or info.get('regularMarketPrice', 0)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))