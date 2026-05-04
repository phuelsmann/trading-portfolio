from fastapi import APIRouter, HTTPException 
from database import engine
from services import StockService

# Initialize the service with the database engine
stock_service = StockService(engine)

router = APIRouter(
    prefix="/api",
    tags=["stock_services"]
)

@router.post("/stocks/sync")
def sync_all_prices():
    """Manually triggers the yfinance sync for all stocks."""
    try:
        # Calling the method from our StockService object
        stock_service.update_all_prices()
        return {"status": "success", "message": "All stock prices have been updated."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/portfolio/summary")
def get_portfolio_summary():
    """Returns the calculated value of all positions and the total portfolio."""
    try:
        # Fetching the updated logic from the service
        summary = stock_service.get_portfolio_overview()
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))