"""
WebSocket роутер для чата — professional real-time messaging.
"""
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, Depends
from typing import Dict, Set
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter()


# Simple connection manager: user_id -> set of websockets
_connections: Dict[int, Set[WebSocket]] = {}


def _get_user_id(token: str) -> int | None:
    payload = decode_token(token)
    if not payload:
        return None
    uid = payload.get("sub") or payload.get("user_id")
    try:
        return int(uid)
    except (TypeError, ValueError):
        return None


async def _broadcast(user1: int, user2: int, data: dict):
    for uid in (user1, user2):
        if uid in _connections:
            dead = []
            for ws in _connections[uid]:
                try:
                    await ws.send_json(data)
                except Exception as e:
                    logger.warning(f"WebSocket send failed: {e}")
                    dead.append(ws)
            for ws in dead:
                _connections[uid].discard(ws)
            if not _connections[uid]:
                del _connections[uid]


@router.websocket("/ws/chat")
async def chat_ws(
    ws: WebSocket,
    token: str = Query(...),
):
    uid = _get_user_id(token)
    if uid is None:
        await ws.close(code=4001)
        return

    _connections.setdefault(uid, set()).add(ws)
    await ws.accept()

    db: Session | None = None
    try:
        while True:
            data = await ws.receive_json()
            action = data.get("action")

            if db is None:
                db = next(get_db())

            if action == "send":
                receiver = data.get("receiver_id")
                content = (data.get("content") or "")[:256]
                reply_to = data.get("reply_to_id")
                if not content or not receiver:
                    continue

                from app.services import chat_service as cs, friends_service as fs
                if not fs.is_friend(db, uid, receiver):
                    continue

                msg = cs.send_message(db, uid, receiver, content, reply_to_id=reply_to)

                from app.models.message import Message
                reply_preview = None
                if msg.reply_to:
                    rs = db.query(User).filter(User.id == msg.reply_to.sender_id).first()
                    reply_preview = {
                        "sender": rs.name if rs else "?",
                        "content": msg.reply_to.content[:80],
                    }

                payload = {
                    "type": "msg",
                    "id": msg.id,
                    "sender_id": msg.sender_id,
                    "receiver_id": msg.receiver_id,
                    "content": msg.content,
                    "sender_name": db.query(User).filter(User.id == uid).first().name,
                    "is_read": False,
                    "is_pinned": bool(msg.is_pinned),
                    "created_at": msg.created_at.isoformat() if msg.created_at else None,
                    "reply_to_id": msg.reply_to_id,
                    "reply": reply_preview,
                    "reactions": {},
                }
                await broadcast_msg(uid, receiver, payload)

            elif action == "react":
                from app.services import chat_service as cs
                mid = data.get("message_id")
                emoji = data.get("emoji")
                partner = data.get("partner_id")
                if mid and emoji and partner:
                    try:
                        r = cs.add_reaction(db, uid, mid, emoji)
                        await broadcast_msg(uid, partner, {
                            "type": "react",
                            "message_id": mid,
                            "emoji": emoji,
                            "action": "add" if r else "remove",
                            "user_id": uid,
                        })
                    except Exception as e:
                        logger.warning(f"Reaction action failed: {e}")

            elif action == "pin":
                from app.services import chat_service as cs
                mid = data.get("message_id")
                partner = data.get("partner_id")
                if mid and partner:
                    try:
                        m = cs.pin_message(db, uid, mid, partner)
                        await broadcast_msg(uid, partner, {
                            "type": "pin",
                            "message_id": mid,
                            "is_pinned": bool(m.is_pinned),
                        })
                    except Exception as e:
                        logger.warning(f"Pin action failed: {e}")

            # Typing indicator
            elif action == "typing":
                partner = data.get("partner_id")
                is_typing = data.get("is_typing", True)
                if partner:
                    await _broadcast(uid, partner, {
                        "type": "typing",
                        "user_id": uid,
                        "is_typing": is_typing,
                    })

            # Edit message
            elif action == "edit":
                from app.services import chat_service as cs
                mid = data.get("message_id")
                new_content = (data.get("content") or "")[:256]
                partner = data.get("partner_id")
                if mid and new_content and partner:
                    try:
                        msg = cs.edit_message(db, uid, mid, new_content)
                        if msg:
                            await broadcast_msg(uid, partner, {
                                "type": "edit",
                                "message_id": mid,
                                "content": msg.content,
                                "edited_at": msg.updated_at.isoformat() if hasattr(msg, 'updated_at') and msg.updated_at else None,
                            })
                    except Exception as e:
                        logger.warning(f"Edit message failed: {e}")

            # Delete message
            elif action == "delete":
                from app.services import chat_service as cs
                mid = data.get("message_id")
                partner = data.get("partner_id")
                if mid and partner:
                    try:
                        success = cs.delete_message(db, uid, mid)
                        if success:
                            await broadcast_msg(uid, partner, {
                                "type": "delete",
                                "message_id": mid,
                            })
                    except Exception as e:
                        logger.warning(f"Delete message failed: {e}")

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"WebSocket connection error: {e}", exc_info=True)
    finally:
        if db:
            db.close()
        if uid in _connections:
            _connections[uid].discard(ws)
            if not _connections[uid]:
                del _connections[uid]
