from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime

# 1. Main Object: Stock
class Stock(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    # ISIN is optional in case it's not available during initial entry
    isin: Optional[str] = Field(default=None, unique=True, index=True) 
    # Symbol is crucial for yfinance API calls
    symbol: str = Field(unique=True, index=True) 
    name: Optional[str] = None
    currency: str = "EUR"
    # Market Data (Cache)
    current_price: Optional[float] = Field(default=0.0)
    last_update: Optional[datetime] = Field(default=None)
    # Portfolio Balance
    shares: float = Field(default=0.0)

# 2. History: Transaction (Buy/Sell)
class Transaction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    # Reference to the stock via symbol
    symbol: str = Field(index=True)
    shares: float
    price_per_share: float
    timestamp: datetime = Field(default_factory=datetime.now)

# 3. Template: Savings Plan
class SavingsPlan(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    amount_eur: float
    interval: str = "monthly"
    execution_day: int = 1
    is_active: bool = True
    last_execution: Optional[datetime] = None # Essential for the scheduler logic

# 4. Price History: For Charts and Analytics
class StockHistory(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    price: float
    timestamp: datetime = Field(default_factory=datetime.now)