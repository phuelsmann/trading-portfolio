import yfinance as yf
from datetime import datetime
from sqlmodel import Session, select
from models import Stock, SavingsPlan, Transaction, StockHistory

class StockService:
    def __init__(self, engine=None):
        self.engine = engine

    @staticmethod
    def get_raw_api_data(symbol: str):
        """Holt Daten von Yahoo für eine Aktie, die noch nicht in der DB ist."""
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info
            if not info or 'symbol' not in info and 'shortName' not in info:
                return None

            # Die gleiche Logik wie in deiner Update-Funktion, nur als Dictionary
            price = info.get('currentPrice') or info.get('regularMarketPrice') or 0
            
            # Dividenden-Logik
            last_div = info.get('lastDividendValue') or 0
            div_rate = info.get('dividendRate')
            interval = round(div_rate / last_div) if div_rate and last_div > 0 else 0
            
            ex_date = ""
            if info.get('exDividendDate'):
                ex_date = datetime.fromtimestamp(info.get('exDividendDate')).strftime('%d.%m.%Y')

            return {
                "symbol": symbol,
                "name": info.get('longName') or info.get('shortName') or symbol,
                "current_price": round(float(price), 2),
                "ter": info.get('ter'),
                "isin": info.get('isin', 'N/A'),
                "pe_ratio": info.get('forwardPE'),
                "dividend_yield": (info.get('dividendYield') or 0) * 100,
                "dividend_interval": interval,
                "next_ex_date": ex_date,
                "recommendation": info.get('recommendationKey', 'N/A').replace('_', ' ').title(),
                "equity_ratio": None, # Bilanz ziehen wir hier nicht (zu langsam für Vorschau)
                "target_prices": {
                    "low": info.get('targetLowPrice'),
                    "mean": info.get('targetMeanPrice'),
                    "high": info.get('targetHighPrice')
                },
                "last_update": datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            }
        except:
            return None

    @staticmethod
    def update_stock_metadata(symbol: str, session: Session):
        """
        Zentraler Service-Punkt: Holt ALLE Daten von Yahoo Finance 
        und speichert sie in der Stock-Tabelle (Cache).
        """
        stock = session.exec(select(Stock).where(Stock.symbol == symbol)).first()
        if not stock:
            return None

        try:
            ticker = yf.Ticker(symbol)
            # info ist teuer (Netzwerk), daher nur einmal abrufen
            info = ticker.info 
            fast = ticker.fast_info

            # 1. Kursdaten (Dynamisch)
            # currentPrice bei Aktien, regularMarketPrice bei ETFs/Fonds
            new_price = info.get('currentPrice') or info.get('regularMarketPrice') or fast.get('last_price', 0)
            stock.current_price = round(float(new_price), 2)
            stock.ter = info.get('ter')
            
            # 2. Fundamentaldaten (Cache)
            stock.pe_ratio = info.get('forwardPE') or info.get('trailingPE')
            stock.dividend_yield = (info.get('dividendYield') or 0) 
            stock.last_dividend = info.get('lastDividendValue') or 0
            
            # Dividenden-Intervall berechnen
            div_rate = info.get('dividendRate')
            if div_rate and stock.last_dividend > 0:
                stock.dividend_interval = round(div_rate / stock.last_dividend)
            
            # Ex-Datum formatieren
            ex_date_ts = info.get('exDividendDate')
            if ex_date_ts:
                stock.next_ex_date = datetime.fromtimestamp(ex_date_ts).strftime('%d.%m.%Y')

            # 3. Analysten & Empfehlungen
            stock.recommendation = info.get('recommendationKey', 'N/A').replace('_', ' ').title()
            stock.target_low = info.get('targetLowPrice')
            stock.target_mean = info.get('targetMeanPrice')
            stock.target_high = info.get('targetHighPrice')

            # 4. Eigenkapitalquote (Nur bei Aktien sinnvoll)
            try:
                balance = ticker.balance_sheet
                if not balance.empty and 'Total Assets' in balance.index:
                    total_assets = balance.loc['Total Assets'].iloc[0]
                    equity = balance.loc['Stockholders Equity'].iloc[0]
                    stock.equity_ratio = (equity / total_assets) * 100
            except:
                stock.equity_ratio = None

            # Metadaten aktualisieren
            stock.last_update = datetime.now()
            
            # Historie mitschreiben
            history_entry = StockHistory(
                symbol=stock.symbol,
                price=stock.current_price,
                timestamp=stock.last_update
            )
            
            session.add(stock)
            session.add(history_entry)
            session.commit()
            print(f"✅ Full Update success: {symbol}")
            return stock
        except Exception as e:
            print(f"❌ Full Update failed for {symbol}: {e}")
            session.rollback()
            return None

    def update_all_prices(self):
        """Wird vom Scheduler (main.py) genutzt, um das gesamte Portfolio zu aktualisieren."""
        with Session(self.engine) as session:
            stocks = session.exec(select(Stock)).all()
            for stock in stocks:
                # Wir nutzen die neue Methode für volle Datenabdeckung
                self.update_stock_metadata(stock.symbol, session)

    def get_portfolio_overview(self):
        """Berechnet Portfolio-Werte basierend auf den Cache-Daten in der DB."""
        with Session(self.engine) as session:
            stocks = session.exec(select(Stock)).all()
            total_val = sum(s.shares * (s.current_price or 0) for s in stocks)
            
            positions = [{
                "symbol": s.symbol,
                "name": s.name,
                "shares": s.shares,
                "price": s.current_price,
                "value_eur": round(s.shares * (s.current_price or 0), 2),
                "performance": 0, # Hier könntest du später (Price - AvgBuy) berechnen
                "last_update": s.last_update
            } for s in stocks]

            return {
                "total_value_eur": round(total_val, 2),
                "position_count": len(positions),
                "details": positions
            }

class StockSavingService:
    def __init__(self, engine):
        self.engine = engine

    def execute_savings_plans(self):
        """Führt Sparpläne aus und nutzt die im Sparplan hinterlegten Stammdaten."""
        with Session(self.engine) as session:
            now = datetime.now()
            due_plans = session.exec(select(SavingsPlan).where(
                SavingsPlan.is_active == True,
                SavingsPlan.execution_day == now.day
            )).all()
            
            for plan in due_plans:
                # Dubletten-Check: Nur einmal pro Monat ausführen
                if plan.last_execution and plan.last_execution.month == now.month and plan.last_execution.year == now.year:
                    continue 
            
                try:
                    # 1. Aktuellen Preis holen
                    ticker = yf.Ticker(plan.symbol)
                    price = ticker.fast_info['last_price']
                    shares_to_buy = plan.amount_eur / price
                    
                    # 2. Transaktion speichern (inkl. manueller Metadaten für die Historie)
                    session.add(Transaction(
                        symbol=plan.symbol, 
                        shares=shares_to_buy, 
                        price_per_share=round(price, 2),
                        transaction_type="buy",
                        manual_name=plan.name,
                        manual_isin=plan.isin,
                        manual_ter=plan.ter
                    ))

                    # 3. Stock updaten oder neu anlegen
                    stock = session.exec(select(Stock).where(Stock.symbol == plan.symbol)).first()
                    
                    if stock:
                        # Bestehende Position: Nur Anteile erhöhen
                        stock.shares += shares_to_buy
                        # Optional: Falls manuelle Daten im Sparplan neuer sind als in Stock
                        if plan.name: stock.name = plan.name
                        if plan.isin: stock.isin = plan.isin
                        if plan.ter: stock.ter = plan.ter
                    else:
                        # Neue Position: Mit allen manuellen Daten aus dem Sparplan anlegen
                        stock = Stock(
                            symbol=plan.symbol, 
                            shares=shares_to_buy,
                            name=plan.name or plan.symbol,
                            isin=plan.isin,
                            ter=plan.ter or 0.0,
                            current_price=round(price, 2)
                        )
                        session.add(stock)
                    
                    # 4. Änderungen speichern
                    session.commit() 

                    # 5. Metadaten-Refresh (für Kennzahlen wie KGV, Dividende etc.)
                    # Da wir Name/ISIN/TER schon manuell haben, ist dieser Call 
                    # hauptsächlich für die restlichen API-Daten (PE Ratio etc.) da.
                    StockService.update_stock_metadata(plan.symbol, session)

                    # 6. Sparplan als ausgeführt markieren
                    plan.last_execution = now
                    session.add(plan)
                    session.commit()
                    
                    print(f"✅ Sparplan ausgeführt: {plan.symbol} ({shares_to_buy:.4f} Stück)")

                except Exception as e:
                    print(f"❌ Sparplan Fehler {plan.symbol}: {e}")
                    session.rollback()