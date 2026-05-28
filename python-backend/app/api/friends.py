from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.friends import (
    FriendshipCreate,
    FriendshipResponse,
    FriendRequestResponse,
    FriendResponse,
    UserSearchResult,
    FriendshipStatus,
)
from app.services import friends_service

router = APIRouter(prefix="/api/friends", tags=["Друзья"])


@router.post("/request", response_model=FriendshipResponse)
def create_friend_request(
    data: FriendshipCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Отправить запрос в друзья."""
    try:
        friendship = friends_service.send_friend_request(
            db=db,
            requester_id=current_user.id,
            addressee_id=data.addressee_id
        )
        return friendship
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/request/{friendship_id}/accept", response_model=FriendshipResponse)
def accept_friend_request(
    friendship_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Принять запрос в друзья."""
    try:
        friendship = friends_service.accept_friend_request(
            db=db,
            friendship_id=friendship_id,
            user_id=current_user.id
        )
        return friendship
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/request/{friendship_id}/reject", response_model=FriendshipResponse)
def reject_friend_request(
    friendship_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Отклонить запрос в друзья."""
    try:
        friendship = friends_service.reject_friend_request(
            db=db,
            friendship_id=friendship_id,
            user_id=current_user.id
        )
        return friendship
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/request/{friendship_id}/cancel", response_model=FriendshipResponse)
def cancel_friend_request(
    friendship_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Отменить отправленный запрос в друзья."""
    try:
        friendship = friends_service.cancel_friend_request(
            db=db,
            friendship_id=friendship_id,
            user_id=current_user.id
        )
        return friendship
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{friend_id}", status_code=204)
def remove_friend(
    friend_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Удалить друга."""
    try:
        friends_service.remove_friend(
            db=db,
            user_id=current_user.id,
            friend_id=friend_id
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{friend_id}/block", response_model=FriendshipResponse)
def block_friend(
    friend_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Заблокировать пользователя."""
    try:
        friendship = friends_service.block_friend(
            db=db,
            user_id=current_user.id,
            friend_id=friend_id
        )
        return friendship
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("", response_model=List[FriendResponse])
def get_friends_list(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Получить список друзей."""
    friendships = friends_service.get_friends(db=db, user_id=current_user.id)
    
    friends = []
    for friendship in friendships:
        # Определяем, кто является другом
        friend_user = friendship.requester if friendship.addressee_id == current_user.id else friendship.addressee
        
        friends.append({
            "id": friend_user.id,
            "email": friend_user.email,
            "name": friend_user.name,
            "created_at": friend_user.created_at,
            "friendship_id": friendship.id,
            "friendship_status": friendship.status,
            "friendship_created_at": friendship.created_at,
        })
    
    return friends


@router.get("/requests", response_model=List[FriendRequestResponse])
def get_friend_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Получить входящие запросы в друзья."""
    requests = friends_service.get_friend_requests(db=db, user_id=current_user.id)
    
    result = []
    for req in requests:
        result.append({
            "id": req.id,
            "requester_id": req.requester_id,
            "addressee_id": req.addressee_id,
            "status": req.status,
            "created_at": req.created_at,
            "updated_at": req.updated_at,
            "requester": {
                "id": req.requester.id,
                "email": req.requester.email,
                "name": req.requester.name,
            }
        })
    
    return result


@router.get("/requests/sent", response_model=List[FriendRequestResponse])
def get_sent_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Получить отправленные запросы в друзья."""
    requests = friends_service.get_sent_requests(db=db, user_id=current_user.id)
    
    result = []
    for req in requests:
        result.append({
            "id": req.id,
            "requester_id": req.requester_id,
            "addressee_id": req.addressee_id,
            "status": req.status,
            "created_at": req.created_at,
            "updated_at": req.updated_at,
            "addressee": {
                "id": req.addressee.id,
                "email": req.addressee.email,
                "name": req.addressee.name,
            }
        })
    
    return result


@router.get("/search", response_model=List[UserSearchResult])
def search_users(
    q: str = Query(..., min_length=1, description="Поисковый запрос"),
    limit: int = Query(20, ge=1, le=100, description="Ограничение количества"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Поиск пользователей."""
    print(f"[API SEARCH] Received query: '{q}', limit: {limit}, current_user: {current_user.name} (ID: {current_user.id})")
    
    try:
        users = friends_service.search_users(
            db=db,
            query=q,
            current_user_id=current_user.id,
            limit=limit
        )
        
        print(f"[API SEARCH] Returning {len(users)} users")
        return users
    except Exception as e:
        print(f"[API SEARCH ERROR] {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Ошибка поиска: {str(e)}")


@router.get("/check/{user_id}", response_model=dict)
def check_friendship(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Проверить, являются ли пользователи друзьями."""
    is_friend = friends_service.is_friend(
        db=db,
        user_id=current_user.id,
        other_user_id=user_id
    )
    
    return {"is_friend": is_friend}
