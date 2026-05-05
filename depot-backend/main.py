from fastapi import FastAPI
from services import StockService, StockSavingService
from contextlib import asynccontextmanager
from apscheduler.schedulers.background import BackgroundScheduler
from database import engine, create_db_and_tables
from routers import stock_savings, stocks, transactions, stocks_services, stock_dividend, stock_search, stock_history

# Initialize services with the database engine
stock_service = StockService(engine)
stock_saving_service = StockSavingService(engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create database tables on startup
    create_db_and_tables()
    
    # Configure and start the Background Scheduler
    scheduler = BackgroundScheduler()
    
    # Schedule recurring jobs (currently set to 60 minutes)
    scheduler.add_job(
        stock_saving_service.execute_savings_plans, 
        'interval', 
        minutes=60
    )
    scheduler.add_job(
        stock_service.update_all_prices, 
        'interval', 
        minutes=60
    )
    
    # Example for production: Run once a day at 1:00 AM
    # scheduler.add_job(stock_saving_service.execute_savings_plans, 'cron', hour=1)
    
    scheduler.start()
    
    yield  # API is running and handling requests
    
    # Shutdown scheduler when the application stops
    scheduler.shutdown()

app = FastAPI(title="Portfolio Visualizer API", lifespan=lifespan)

# Include routers from different modules
app.include_router(stocks.router)
app.include_router(transactions.router)
app.include_router(stock_savings.router)
app.include_router(stocks_services.router)
app.include_router(stock_dividend.router)#
app.include_router(stock_search.router)
app.include_router(stock_history.router)