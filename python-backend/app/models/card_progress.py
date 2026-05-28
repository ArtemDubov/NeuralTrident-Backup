from datetime import datetime

from sqlalchemy import Column, Integer, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship

from app.core.database import Base


class CardProgress(Base):
    """Модель прогресса карточки (для интервальных повторений)."""

    __tablename__ = "card_progress"
    __table_args__ = (
        Index("ix_card_progress_user", "user_id"),
        Index("ix_card_progress_user_card", "user_id", "card_id"),
        Index("ix_card_progress_next_review", "next_review"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    card_id = Column(Integer, ForeignKey("cards.id"), nullable=False, index=True)
    
    # Параметры алгоритма SM-2
    interval = Column(Integer, default=0)  # Интервал до следующего повторения (дни)
    repetitions = Column(Integer, default=0)  # Количество успешных повторений
    ease_factor = Column(Integer, default=250)  # Коэффициент лёгкости (250 = 2.5)
    next_review = Column(DateTime, nullable=True)  # Дата следующего повторения
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Связи
    user = relationship("User", back_populates="card_progress")
    card = relationship("Card", back_populates="progress")
