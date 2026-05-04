from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from typing import List
from database import get_session
from models import SavingsPlan 

router = APIRouter(
    prefix="/api",
    tags=["savings_plan"]
)

@router.post("/saving-plan/", response_model=SavingsPlan)
def create_savings_plan(savings_plan: SavingsPlan, session: Session = Depends(get_session)):
    session.add(savings_plan)
    session.commit()
    session.refresh(savings_plan)
    return savings_plan


@router.get("/saving-plans/", response_model=List[SavingsPlan])
def get_savings_plans(session: Session = Depends(get_session)):
    statement = select(SavingsPlan)
    results = session.exec(statement).all()
    return results