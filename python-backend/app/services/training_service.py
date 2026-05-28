from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy.orm import Session

from app.models.card import Card
from app.models.card_progress import CardProgress
from app.models.training_session import TrainingSession
from app.models.user import User


class SM2Algorithm:
    """Алгоритм интервальных повторений SuperMemo-2."""
    
    @staticmethod
    def calculate_next_interval(
        repetitions: int,
        ease_factor: int,
        quality: int
    ) -> tuple[int, int, int]:
        """
        Расчет следующего интервала повторения.
        
        Args:
            repetitions: Количество успешных повторений
            ease_factor: Коэффициент лёгкости (250 = 2.5)
            quality: Оценка качества ответа (0-5)
        
        Returns:
            (interval, new_repetitions, new_ease_factor)
        """
        # Если качество ответа низкое (меньше 3)
        if quality < 3:
            # Сбрасываем повторения
            return 0, 0, ease_factor
        
        # Обновляем коэффициент лёгкости
        new_ease_factor = max(130, ease_factor + (5 - quality) * (40 + (5 - quality) * 10))
        
        # Увеличиваем количество повторений
        new_repetitions = repetitions + 1
        
        # Рассчитываем интервал
        if new_repetitions == 1:
            interval = 1
        elif new_repetitions == 2:
            interval = 6
        else:
            # Для упрощения используем линейный рост на основе НОВОГО количества повторений
            interval = new_repetitions * 3
        
        return interval, new_repetitions, new_ease_factor


def get_cards_for_review(db: Session, user_id: int) -> list[Card]:
    """Получение карточек, готовых к повторению."""
    now = datetime.utcnow()

    # Находим все прогрессы пользователя
    progress_list = db.query(CardProgress).filter(
        CardProgress.user_id == user_id,
        CardProgress.next_review <= now
    ).all()

    # Возвращаем сами карточки
    cards = [progress.card for progress in progress_list]
    return cards


def initialize_card_progress_for_set(
    db: Session,
    user_id: int,
    card_set_id: int
) -> int:
    """
    Инициализирует CardProgress для всех карточек набора, у которых ещё нет прогресса.
    Возвращает количество инициализированных карточек.
    """
    from app.models.card_set import CardSet

    # Проверяем что набор существует
    card_set = db.query(CardSet).filter(CardSet.id == card_set_id).first()
    if not card_set:
        return 0

    # Находим все карточки набора
    cards = db.query(Card).filter(Card.card_set_id == card_set_id).all()

    initialized = 0
    for card in cards:
        # Проверяем есть ли уже прогресс
        existing = db.query(CardProgress).filter(
            CardProgress.user_id == user_id,
            CardProgress.card_id == card.id
        ).first()

        if not existing:
            # Создаём прогрс с interval=0 — карточка готова к повторению сразу
            progress = CardProgress(
                user_id=user_id,
                card_id=card.id,
                interval=0,
                repetitions=0,
                ease_factor=250,
                next_review=datetime.utcnow()
            )
            db.add(progress)
            initialized += 1

    if initialized > 0:
        db.commit()

    return initialized


def update_card_progress(
    db: Session,
    user_id: int,
    card_id: int,
    quality: int
) -> CardProgress:
    """
    Обновление прогресса карточки после ответа.
    
    Args:
        quality: Оценка качества (0-5), где 5 - отлично помню
    """
    # Находим или создаем прогресс
    progress = db.query(CardProgress).filter(
        CardProgress.user_id == user_id,
        CardProgress.card_id == card_id
    ).first()
    
    if not progress:
        progress = CardProgress(
            user_id=user_id,
            card_id=card_id,
            interval=0,
            repetitions=0,
            ease_factor=250
        )
        db.add(progress)
    
    # Рассчитываем новый интервал
    interval, new_repetitions, new_ease_factor = SM2Algorithm.calculate_next_interval(
        repetitions=progress.repetitions,
        ease_factor=progress.ease_factor,
        quality=quality
    )
    
    # Обновляем параметры
    progress.interval = interval
    progress.repetitions = new_repetitions
    progress.ease_factor = new_ease_factor
    progress.next_review = datetime.utcnow() + timedelta(days=interval)
    
    db.commit()
    db.refresh(progress)
    
    return progress


def create_training_session(
    db: Session,
    user_id: int,
    card_set_id: int,
    mode: str
) -> TrainingSession:
    """Создание сессии тренировки."""
    session = TrainingSession(
        user_id=user_id,
        card_set_id=card_set_id,
        mode=mode
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def submit_answer(
    db: Session,
    session_id: int,
    is_correct: bool
) -> TrainingSession:
    """Отправка ответа в сессии."""
    session = db.query(TrainingSession).filter(TrainingSession.id == session_id).first()
    if not session:
        raise ValueError("Сессия не найдена")
    
    session.total_answers += 1
    if is_correct:
        session.correct_answers += 1
    
    # Обновляем процент
    if session.total_answers > 0:
        session.score = (session.correct_answers / session.total_answers) * 100
    
    db.commit()
    db.refresh(session)
    return session


def complete_session(db: Session, session_id: int) -> TrainingSession:
    """Завершение сессии тренировки."""
    from app.services.profile_service import update_training_stats
    from app.services.card_set_stats_service import increment_set_stats

    session = db.query(TrainingSession).filter(TrainingSession.id == session_id).first()
    if not session:
        raise ValueError("Сессия не найдена")

    session.completed = True
    session.completed_at = datetime.utcnow()

    # Вычисляем длительность сессии в минутах
    session_duration_minutes = 0
    if session.created_at and session.completed_at:
        duration = (session.completed_at - session.created_at).total_seconds() / 60
        session_duration_minutes = max(1, int(round(duration)))

    db.commit()
    db.refresh(session)

    # Обновляем статистику пользователя
    update_training_stats(
        db=db,
        user_id=session.user_id,
        cards_count=session.total_answers,
        training_time=session_duration_minutes
    )

    # Обновляем статистику набора
    increment_set_stats(
        db=db,
        user_id=session.user_id,
        card_set_id=session.card_set_id,
        cards_reviewed=session.total_answers,
        correct=session.correct_answers,
        training_time=session_duration_minutes
    )

    return session
