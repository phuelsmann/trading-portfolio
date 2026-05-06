from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlmodel import Session, select
from database import get_session
from models import Stock, Transaction
from services import StockService  # Den Service importieren
import yfinance as yf

router = APIRouter(
    prefix="/api/transaction",
    tags=["transaction"]
)

@router.post("/", response_model=Transaction)
def create_transaction(
    transaction: Transaction, 
    background_tasks: BackgroundTasks, # BackgroundTasks hinzufügen
    session: Session = Depends(get_session)
):
    # 1. Symbol vereinheitlichen
    transaction.symbol = transaction.symbol.upper()
    session.add(transaction)
    
    # 2. Prüfen, ob Aktie bereits im Portfolio existiert
    statement = select(Stock).where(Stock.symbol == transaction.symbol)
    stock = session.exec(statement).first()
    
    if stock:
        # Aktie existiert -> Nur Bestand und Preis aktualisieren
        stock.shares += transaction.shares
        stock.current_price = transaction.price_per_share
    else:
        # Aktie ist neu -> Basisdaten aus Modal oder API ziehen
        display_name = transaction.manual_name
        fetched_isin = transaction.manual_isin
        ter_value = transaction.manual_ter or 0.0

        # Backup: Falls Modal-Daten fehlen, kurz yfinance fragen (nur Basisdaten)
        if not display_name or not fetched_isin or fetched_isin == "N/A":
            try:
                ticker = yf.Ticker(transaction.symbol)
                info = ticker.info
                if info:
                    display_name = display_name or info.get('longName') or info.get('shortName')
                    if not fetched_isin or fetched_isin == "N/A":
                        isin_api = getattr(ticker, 'isin', info.get('isin', "N/A"))
                        fetched_isin = isin_api() if callable(isin_api) else isin_api
                    if ter_value == 0.0:
                        ter_value = (info.get('annualReportExpenseRatio') or 0.0) * 100
            except:
                pass

        # Neuen Stock-Eintrag erstellen
        new_stock = Stock(
            symbol=transaction.symbol,
            isin=str(fetched_isin) if fetched_isin else "N/A",
            name=display_name or transaction.symbol,
            ter=ter_value,
            shares=transaction.shares,
            current_price=transaction.price_per_share 
        )
        session.add(new_stock)
        
        # WICHTIG: Sobald die Aktie angelegt ist, triggern wir im Hintergrund 
        # den Full-Update für KGV, Dividenden, Analysten-Ziele etc.
        # Wir übergeben die session_factory (get_session), damit der Task seine eigene Session öffnen kann
        from database import engine
        def run_full_initial_update():
            with Session(engine) as bg_session:
                StockService.update_stock_metadata(transaction.symbol, bg_session)
        
        background_tasks.add_task(run_full_initial_update)

    try:
        session.commit()
        session.refresh(transaction)
        return transaction
    except Exception as e:
        session.rollback()
        raise HTTPException(
            status_code=400, 
            detail=f"Fehler beim Speichern: {str(e)}"
        )