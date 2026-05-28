from sqlalchemy.orm import Session, joinedload, subqueryload
from typing import List, Optional, Dict
from datetime import datetime
from app.models.message import Message, MessageReaction
from app.models.user import User

MAX_MESSAGES_IN_CHAT = 100
MAX_PINNED_PER_CHAT = 3
MAX_CONTENT_LENGTH = 256


def send_message(db: Session, sender_id: int, receiver_id: int, content: str,
                 reply_to_id: Optional[int] = None) -> Message:
    """Отправить сообщение. Удаляет старые если превышен лимит."""
    # Обрезаем контент
    content = content[:MAX_CONTENT_LENGTH]

    message = Message(
        sender_id=sender_id,
        receiver_id=receiver_id,
        content=content,
        reply_to_id=reply_to_id,
    )
    db.add(message)
    db.flush()  # получаем ID

    # Удаляем старые сообщения если превышен лимит
    _trim_old_messages(db, sender_id, receiver_id)

    db.commit()
    db.refresh(message)
    return message


def _trim_old_messages(db: Session, sender_id: int, receiver_id: int):
    """Оставить только MAX_MESSAGES_IN_CHAT последних сообщений."""
    all_msgs = db.query(Message.id).filter(
        (
            (Message.sender_id == sender_id) & (Message.receiver_id == receiver_id)
        ) | (
            (Message.sender_id == receiver_id) & (Message.receiver_id == sender_id)
        )
    ).order_by(Message.created_at.desc()).all()

    if len(all_msgs) > MAX_MESSAGES_IN_CHAT:
        ids_to_delete = [m.id for m in all_msgs[MAX_MESSAGES_IN_CHAT:]]
        db.query(Message).filter(Message.id.in_(ids_to_delete)).delete(synchronize_session=False)
        db.commit()


def add_reaction(db: Session, user_id: int, message_id: int, emoji: str) -> Optional[MessageReaction]:
    """Добавить или удалить реакцию. Повторная реакция = удаление."""
    existing = db.query(MessageReaction).filter(
        MessageReaction.message_id == message_id,
        MessageReaction.user_id == user_id,
        MessageReaction.emoji == emoji,
    ).first()

    if existing:
        db.delete(existing)
        db.commit()
        return None

    reaction = MessageReaction(message_id=message_id, user_id=user_id, emoji=emoji)
    db.add(reaction)
    db.commit()
    db.refresh(reaction)
    return reaction


def pin_message(db: Session, user_id: int, message_id: int, partner_id: int) -> Message:
    """Закрепить сообщение. Максимум MAX_PINNED_PER_CHAT на чат."""
    msg = db.query(Message).filter(Message.id == message_id).first()
    if not msg:
        raise ValueError("Сообщение не найдено")

    # Проверяем что сообщение из этого чата
    if not ((msg.sender_id == user_id and msg.receiver_id == partner_id) or
            (msg.sender_id == partner_id and msg.receiver_id == user_id)):
        raise ValueError("Сообщение не из этого чата")

    # Считаем закреплённые
    pinned_count = db.query(Message).filter(
        Message.is_pinned == True,
        (
            (Message.sender_id == user_id) & (Message.receiver_id == partner_id)
        ) | (
            (Message.sender_id == partner_id) & (Message.receiver_id == user_id)
        )
    ).count()

    if pinned_count >= MAX_PINNED_PER_CHAT and not msg.is_pinned:
        raise ValueError(f"Максимум {MAX_PINNED_PER_CHAT} закреплённых сообщений")

    msg.is_pinned = not msg.is_pinned
    db.commit()
    db.refresh(msg)
    return msg


def get_conversations(db: Session, user_id: int) -> List[dict]:
    """Получить список диалогов. Batch-fetch пользователей для избежания N+1."""
    messages = db.query(Message).filter(
        (Message.sender_id == user_id) | (Message.receiver_id == user_id)
    ).order_by(Message.created_at.desc()).all()

    # Собираем все уникальные partner_id
    partner_ids = set()
    for msg in messages:
        partner_id = msg.receiver_id if msg.sender_id == user_id else msg.sender_id
        partner_ids.add(partner_id)

    # Один batch-запрос вместо N отдельных
    users = db.query(User).filter(User.id.in_(partner_ids)).all()
    user_map = {u.id: u.name for u in users}

    conversations = {}
    for msg in messages:
        partner_id = msg.receiver_id if msg.sender_id == user_id else msg.sender_id

        if partner_id not in conversations:
            conversations[partner_id] = {
                "user_id": partner_id,
                "user_name": user_map.get(partner_id, "Unknown"),
                "last_message": msg.content,
                "last_message_at": msg.created_at,
                "unread_count": 0,
            }

        if msg.receiver_id == user_id and not msg.is_read:
            conversations[partner_id]["unread_count"] += 1

    return sorted(conversations.values(), key=lambda x: x["last_message_at"] or datetime(1970, 1, 1), reverse=True)


def _serialize_message(msg, current_user_id, user_cache: dict = None) -> dict:
    """Сериализовать сообщение в dict. user_cache — dict {id: name} для избежания доп. запросов."""
    sender = msg.sender
    sender_name = sender.name if sender else (user_cache.get(msg.sender_id, "Unknown") if user_cache else "Unknown")

    # Реакции
    reactions = {}
    for r in msg.reactions:
        emoji = r.emoji
        if emoji not in reactions:
            reactions[emoji] = {"count": 0, "user_ids": []}
        reactions[emoji]["count"] += 1
        reactions[emoji]["user_ids"].append(r.user_id)

    # Ответ
    reply_content = None
    reply_sender_name = None
    if msg.reply_to:
        reply_content = msg.reply_to.content
        reply_sender = msg.reply_to.sender
        if reply_sender:
            reply_sender_name = reply_sender.name
        elif user_cache:
            reply_sender_name = user_cache.get(msg.reply_to.sender_id, "Unknown")
        else:
            reply_sender_name = "Unknown"

    return {
        "id": msg.id,
        "sender_id": msg.sender_id,
        "receiver_id": msg.receiver_id,
        "content": msg.content,
        "sender_name": sender_name,
        "is_read": msg.is_read,
        "is_pinned": msg.is_pinned or False,
        "created_at": msg.created_at.isoformat() if msg.created_at else None,
        "reply_to_id": msg.reply_to_id,
        "reply_to_content": reply_content,
        "reply_to_sender": reply_sender_name,
        "reactions": reactions,
    }


def get_messages(db: Session, user_id: int, partner_id: int, limit: int = 100) -> List[dict]:
    """Получить историю сообщений."""
    try:
        messages = db.query(Message).options(
            joinedload(Message.reactions).joinedload(MessageReaction.user),
            joinedload(Message.reply_to),
            joinedload(Message.sender),
            subqueryload(Message.reply_to).joinedload(Message.sender),  # Загружаем sender ответа
        ).filter(
            (
                (Message.sender_id == user_id) & (Message.receiver_id == partner_id)
            ) | (
                (Message.sender_id == partner_id) & (Message.receiver_id == user_id)
            )
        ).order_by(Message.created_at.desc()).limit(limit).all()

        for msg in messages:
            if msg.receiver_id == user_id and not msg.is_read:
                msg.is_read = True

        db.commit()

        result = []
        for msg in reversed(messages):
            result.append(_serialize_message(msg, user_id))

        return result
    except Exception as e:
        print(f"Error in get_messages: {e}")
        import traceback
        traceback.print_exc()
        raise


def mark_all_read(db: Session, user_id: int, partner_id: int):
    """Отметить все сообщения как прочитанные."""
    db.query(Message).filter(
        Message.sender_id == partner_id,
        Message.receiver_id == user_id,
        Message.is_read == False,
    ).update({"is_read": True})
    db.commit()


def get_unread_count(db: Session, user_id: int) -> int:
    """Получить количество непрочитанных сообщений для пользователя."""
    count = db.query(Message).filter(
        Message.receiver_id == user_id,
        Message.is_read == False
    ).count()
    return count


def get_pinned_messages(db: Session, user_id: int, partner_id: int) -> List[dict]:
    """Получить закреплённые сообщения чата."""
    messages = db.query(Message).options(
        joinedload(Message.sender),
    ).filter(
        Message.is_pinned == True,
        (
            (Message.sender_id == user_id) & (Message.receiver_id == partner_id)
        ) | (
            (Message.sender_id == partner_id) & (Message.receiver_id == user_id)
        )
    ).order_by(Message.created_at.desc()).all()

    return [_serialize_message(msg, user_id) for msg in messages]


def edit_message(db: Session, user_id: int, message_id: int, new_content: str):
    """Редактировать сообщение. Только автор может редактировать."""
    msg = db.query(Message).filter(Message.id == message_id).first()
    if not msg:
        return None
    
    # Проверяем что пользователь - автор сообщения
    if msg.sender_id != user_id:
        return None
    
    # Обновляем контент и timestamp редактирования
    msg.content = new_content[:MAX_CONTENT_LENGTH]
    msg.updated_at = datetime.utcnow()  # Добавим поле updated_at в модель
    
    db.commit()
    db.refresh(msg)
    return msg


def delete_message(db: Session, user_id: int, message_id: int) -> bool:
    """Удалить сообщение. Только автор может удалить."""
    msg = db.query(Message).filter(Message.id == message_id).first()
    if not msg:
        return False
    
    # Проверяем что пользователь - автор сообщения
    if msg.sender_id != user_id:
        return False
    
    db.delete(msg)
    db.commit()
    return True

