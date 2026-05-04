import yfinance as yf
from datetime import datetime
from sqlmodel import Session, select
from models import Stock, SavingsPlan, Transaction, StockHistory

class StockService:
    def __init__(self, engine):
        self.engine = engine

    def update_all_prices(self):
        """Iterates through all stocks in the DB and updates prices via yfinance."""
        with Session(self.engine) as session:
            statement = select(Stock)
            stocks = session.exec(statement).all()
            
            if not stocks:
                print("No stocks found in the database.")
                return

            for stock in stocks:
                try:
                    ticker = yf.Ticker(stock.symbol)
                    # Fetching the last price
                    new_price = round(float(ticker.fast_info['last_price']), 2)
                    current_time = datetime.now()
                    
                    # 1. Update the Stock table
                    stock.current_price = new_price
                    stock.last_update = current_time
                    session.add(stock)

                    # 2. Add entry to StockHistory table
                    history_entry = StockHistory(
                        symbol=stock.symbol,
                        price=new_price,
                        timestamp=current_time
                    )
                    session.add(history_entry)
                    
                    print(f"✅ Updated {stock.symbol}: {new_price}")
                except Exception as e:
                    print(f"❌ Error updating {stock.symbol}: {e}")
            
            # Save all changes at once
            session.commit()

    def get_portfolio_overview(self):
        """Calculates the value of each position and the total portfolio value."""
        with Session(self.engine) as session:
            stocks = session.exec(select(Stock)).all()
            
            total_portfolio_value = 0.0
            positions = []

            for stock in stocks:
                # Calculate value (shares * current_price)
                position_value = round(stock.shares * (stock.current_price or 0.0), 2)
                total_portfolio_value += position_value
                
                positions.append({
                    "symbol": stock.symbol,
                    "name": stock.name,
                    "shares": stock.shares,
                    "price": stock.current_price,
                    "value_eur": position_value,
                    "last_update": stock.last_update
                })

            return {
                "total_value_eur": round(total_portfolio_value, 2),
                "currency": "EUR",
                "position_count": len(positions),
                "details": positions
            }

class StockSavingService:
    def __init__(self, engine):
        self.engine = engine

    def execute_savings_plans(self):
        """Checks for due savings plans and executes them."""
        print("⏰ Savings Plan Manager checking for due plans...")
        
        with Session(self.engine) as session:
            now = datetime.now()
            today_day = now.day
            
            statement = select(SavingsPlan).where(
                SavingsPlan.is_active == True,
                SavingsPlan.execution_day == today_day
            )
            due_plans = session.exec(statement).all()
            
            for plan in due_plans:
                # Prevent double execution in the same month and year
                if plan.last_execution and \
                   plan.last_execution.month == now.month and \
                   plan.last_execution.year == now.year:
                    print(f"Skipping {plan.symbol}, already executed this month.")
                    continue 
                    
                print(f"Executing Savings Plan for {plan.symbol}...")
            
                try:
                    ticker = yf.Ticker(plan.symbol)
                    market_price = ticker.fast_info['last_price']
                    
                    if market_price <= 0:
                        print(f"Could not fetch price for {plan.symbol}.")
                        continue

                    # Calculate fractional shares: Amount / Price
                    shares_to_buy = plan.amount_eur / market_price
                    
                    # 1. Create a Transaction record
                    new_transaction = Transaction(
                        symbol=plan.symbol,
                        shares=shares_to_buy,
                        price_per_share=round(market_price, 2),
                        timestamp=now
                    )
                    session.add(new_transaction)

                    # 2. Update existing Stock or create a new one
                    stock_statement = select(Stock).where(Stock.symbol == plan.symbol)
                    stock = session.exec(stock_statement).first()
                    
                    if stock:
                        stock.shares += shares_to_buy
                        stock.current_price = round(market_price, 2)
                        stock.last_update = now
                    else:
                        new_stock = Stock(
                            symbol=plan.symbol,
                            name=ticker.info.get('longName', plan.symbol),
                            shares=shares_to_buy,
                            current_price=round(market_price, 2),
                            last_update=now
                        )
                        session.add(new_stock)

                    # 3. Mark plan as executed
                    plan.last_execution = now
                    session.add(plan)
                    print(f"✅ Success: Bought {shares_to_buy:.4f} shares of {plan.symbol}.")

                except Exception as e:
                    print(f"❌ Error executing plan for {plan.symbol}: {e}")

            session.commit()