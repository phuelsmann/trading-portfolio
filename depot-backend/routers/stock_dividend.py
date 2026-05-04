from fastapi import APIRouter, Depends, HTTPException
import yfinance as yf

router = APIRouter(
    prefix="/api/stocks",
    tags=["dividends"]
)

@router.get("/{symbol}/dividends")
def get_stock_dividends(symbol: str):
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        
        return {
            "symbol": symbol,
            "dividend_yield": info.get('dividendYield', 0.0),
            "dividend_rate": info.get('dividendRate', 0.0),
            "ex_dividend_date": info.get('exDividendDate', None), # Timestamp
            "payout_ratio": info.get('payoutRatio', 0.0)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))