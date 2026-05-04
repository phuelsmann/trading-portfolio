from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from typing import List
from database import get_session
from models import Stock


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