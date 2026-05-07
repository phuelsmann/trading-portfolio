from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime

# 1. Main Object: Stock (Jetzt als vollwertiger Datenspeicher/Cache)
class Stock(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(unique=True, index=True) 
    isin: Optional[str] = Field(default="N/A", index=True) 
    name: Optional[str] = None
    currency: str = "EUR"
    
    # --- Statische Kennzahlen (Manuell editiert oder selten geändert) ---
    ter: Optional[float] = Field(default=0.0)
    
    # --- Dynamische Kennzahlen (Cache für yfinance Daten) ---
    current_price: Optional[float] = Field(default=0.0)
    pe_ratio: Optional[float] = Field(default=None)         # KGV
    equity_ratio: Optional[float] = Field(default=None)     # Eigenkapitalquote
    dividend_yield: Optional[float] = Field(default=0.0)    # Dividendenrendite
    last_dividend: Optional[float] = Field(default=0.0)
    dividend_interval: Optional[int] = Field(default=None)  # 1, 2, 4, 12
    next_ex_date: Optional[str] = Field(default="N/A")
    
    # Analysten & Trends
    recommendation: Optional[str] = Field(default="N/A")
    target_low: Optional[float] = Field(default=None)
    target_mean: Optional[float] = Field(default=None)
    target_high: Optional[float] = Field(default=None)
    
    # --- Metadaten & Portfolio ---
    last_update: Optional[datetime] = Field(default=None) # Wann wurde die API zuletzt gefragt?
    shares: float = Field(default=0.0)

# 2. History: Transaction
class Transaction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    shares: float
    price_per_share: float
    timestamp: datetime = Field(default_factory=datetime.now)
    transaction_type: str = "buy" # "buy" oder "sell"
    
    # Felder für die initiale Erfassung im Frontend-Modal
    manual_name: Optional[str] = None
    manual_isin: Optional[str] = None
    manual_ter: Optional[float] = 0.0

# 3. Template: Savings Plan (Bleibt vorerst gleich)
class SavingsPlan(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    amount_eur: float
    interval: str = "monthly"
    execution_day: int = 1
    is_active: bool = True
    last_execution: Optional[datetime] = None
    
    # Diese Felder speichern die Infos aus deinem Review-Modal
    name: Optional[str] = None
    isin: Optional[str] = None
    ter: Optional[float] = 0.0

# 4. Price History: (Bleibt gleich)
class StockHistory(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    symbol: str = Field(index=True)
    price: float
    timestamp: datetime = Field(default_factory=datetime.now)