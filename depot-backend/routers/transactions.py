from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from database import get_session
from models import Stock, Transaction
import yfinance as yf


router = APIRouter(
    prefix="/api/transaction",
    tags=["transaction"]
)

@router.post("/", response_model=Transaction)
def create_transaction(transaction: Transaction, session: Session = Depends(get_session)):
    """
    Records a new transaction and automatically updates the 
    corresponding stock balance in the portfolio.
    """
    # 1. Add the transaction to the database
    session.add(transaction)
    
    # 2. Check if the stock already exists in the portfolio
    statement = select(Stock).where(Stock.symbol == transaction.symbol)
    stock = session.exec(statement).first()
    
    if stock:
        # Stock exists -> Increase the shares balance
        stock.shares += transaction.shares
    else:
        # Stock is new -> Fetch the name via yfinance and create a new position
        display_name = transaction.symbol
        try:
            ticker = yf.Ticker(transaction.symbol)
            display_name = ticker.info.get('longName', transaction.symbol)
        except Exception:
            # Fallback if yfinance fetch fails
            pass

        new_stock = Stock(
            symbol=transaction.symbol,
            name=display_name,
            shares=transaction.shares,
            # Initialize with 0.0, will be updated by the next sync
            current_price=transaction.price_per_share 
        )
        session.add(new_stock)
        
    try:
        session.commit()
        session.refresh(transaction)
        return transaction
    except Exception as e:
        session.rollback()
        raise HTTPException(
            status_code=400, 
            detail=f"Error saving transaction: {str(e)}"
        )
    
