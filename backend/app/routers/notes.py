from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.database import get_db
from app.models.user import User
from app.models.appointment import BarberNote
from app.schemas.appointment import BarberNoteOut, BarberNoteCreate, BarberNoteUpdate
from app.dependencies import require_staff

router = APIRouter()


@router.get("", response_model=list[BarberNoteOut])
async def list_notes(
    client_id: str | None = Query(None),
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List barber's notes, optionally filtered by client."""
    query = select(BarberNote).where(BarberNote.barber_id == user.id)
    if client_id:
        query = query.where(BarberNote.client_id == client_id)

    query = query.order_by(BarberNote.created_at.desc())
    result = await db.execute(query)
    notes = result.scalars().all()

    notes_out = []
    for note in notes:
        client_result = await db.execute(select(User).where(User.id == note.client_id))
        client = client_result.scalar_one_or_none()
        client_name = f"{client.first_name} {client.last_name or ''}".strip() if client else "Неизвестный"

        notes_out.append(BarberNoteOut(
            id=note.id,
            client_id=note.client_id,
            barber_id=note.barber_id,
            content=note.content,
            created_at=note.created_at,
            client_name=client_name,
        ))

    return notes_out


@router.post("", response_model=BarberNoteOut, status_code=201)
async def create_note(
    data: BarberNoteCreate,
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new note about a client."""
    # Validate client exists
    client_result = await db.execute(select(User).where(User.id == data.client_id))
    client = client_result.scalar_one_or_none()
    if not client:
        raise HTTPException(status_code=404, detail="Клиент не найден")

    note = BarberNote(
        client_id=data.client_id,
        barber_id=user.id,
        content=data.content,
    )
    db.add(note)
    await db.flush()
    await db.refresh(note)

    client_name = f"{client.first_name} {client.last_name or ''}".strip()

    return BarberNoteOut(
        id=note.id,
        client_id=note.client_id,
        barber_id=note.barber_id,
        content=note.content,
        created_at=note.created_at,
        client_name=client_name,
    )


@router.put("/{note_id}", response_model=BarberNoteOut)
async def update_note(
    note_id: str,
    data: BarberNoteUpdate,
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a barber's note."""
    result = await db.execute(
        select(BarberNote).where(
            and_(BarberNote.id == note_id, BarberNote.barber_id == user.id)
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Заметка не найдена")

    note.content = data.content
    await db.flush()
    await db.refresh(note)

    client_result = await db.execute(select(User).where(User.id == note.client_id))
    client = client_result.scalar_one_or_none()
    client_name = f"{client.first_name} {client.last_name or ''}".strip() if client else "Неизвестный"

    return BarberNoteOut(
        id=note.id,
        client_id=note.client_id,
        barber_id=note.barber_id,
        content=note.content,
        created_at=note.created_at,
        client_name=client_name,
    )


@router.delete("/{note_id}")
async def delete_note(
    note_id: str,
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a barber's note."""
    result = await db.execute(
        select(BarberNote).where(
            and_(BarberNote.id == note_id, BarberNote.barber_id == user.id)
        )
    )
    note = result.scalar_one_or_none()
    if not note:
        raise HTTPException(status_code=404, detail="Заметка не найдена")

    await db.delete(note)
    await db.flush()
    return {"detail": "Заметка удалена"}
