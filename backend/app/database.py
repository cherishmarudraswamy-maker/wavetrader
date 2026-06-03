from sqlalchemy import create_engine, Column, String, Float, Integer, DateTime, Text, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime, timezone
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./wavetrader.db")

# SQLite compat: use connect_args only for sqlite
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class PortfolioSnapshotDB(Base):
    __tablename__ = "portfolio_snapshots"

    id = Column(String, primary_key=True)
    upload_date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    filename = Column(String, nullable=False)
    total_value = Column(Float, default=0.0)
    total_cost_basis = Column(Float, default=0.0)
    total_unrealized_pnl = Column(Float, default=0.0)
    total_unrealized_pnl_pct = Column(Float, default=0.0)
    cash_balance = Column(Float, default=0.0)
    buying_power = Column(Float, default=0.0)
    holdings_json = Column(Text, nullable=False)  # JSON string of holdings


def create_tables():
    Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
