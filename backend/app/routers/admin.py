from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from datetime import date as date_type

from app.database import get_db
from app.models.user import User
from app.models.appointment import Appointment
from app.models.service import Service
from app.schemas.auth import UserOut
from app.schemas.appointment import AppointmentOut
from app.dependencies import require_admin

router = APIRouter()


@router.get("/clients", response_model=list[UserOut])
async def list_clients(
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """List all clients (admin only)."""
    result = await db.execute(
        select(User).where(User.role == "client").order_by(User.created_at.desc())
    )
    return result.scalars().all()


@router.get("/clients/{client_id}", response_model=UserOut)
async def get_client_detail(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Get client profile with history (admin only)."""
    result = await db.execute(
        select(User).where(and_(User.id == client_id, User.role == "client"))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Клиент не найден")
    return user


@router.get("/clients/{client_id}/history")
async def get_client_history(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Get client's appointment history (admin only)."""
    result = await db.execute(
        select(User).where(and_(User.id == client_id, User.role == "client"))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Клиент не найден")

    appt_result = await db.execute(
        select(Appointment)
        .where(Appointment.client_id == client_id)
        .order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
    )
    appointments = appt_result.scalars().all()

    history = []
    for appt in appointments:
        svc_result = await db.execute(select(Service).where(Service.id == appt.service_id))
        service = svc_result.scalar_one_or_none()
        barber_result = await db.execute(select(User).where(User.id == appt.barber_id))
        barber = barber_result.scalar_one()

        history.append({
            "id": appt.id,
            "appointment_date": str(appt.appointment_date),
            "start_time": str(appt.start_time),
            "end_time": str(appt.end_time),
            "status": appt.status,
            "service_name": service.name if service else "Удалена",
            "service_price": service.price if service else 0,
            "barber_name": f"{barber.first_name} {barber.last_name or ''}".strip() if barber else "Неизвестен",
        })

    return {
        "client_id": client_id,
        "total_visits": len([h for h in history if h["status"] == "completed"]),
        "total_spent": sum(h["service_price"] for h in history if h["status"] == "completed"),
        "history": history,
    }


@router.get("/barber/{barber_id}/clients/{client_id}/history")
async def get_client_history_for_barber(
    barber_id: str,
    client_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Get client's history with specific barber (for barber to view)."""
    from app.dependencies import require_staff

    appt_result = await db.execute(
        select(Appointment)
        .where(
            and_(
                Appointment.client_id == client_id,
                Appointment.barber_id == barber_id,
            )
        )
        .order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
    )
    appointments = appt_result.scalars().all()

    history = []
    for appt in appointments:
        svc_result = await db.execute(select(Service).where(Service.id == appt.service_id))
        service = svc_result.scalar_one_or_none()

        history.append({
            "id": appt.id,
            "appointment_date": str(appt.appointment_date),
            "start_time": str(appt.start_time),
            "status": appt.status,
            "service_name": service.name if service else "Удалена",
            "service_price": service.price if service else 0,
        })

    return {"client_id": client_id, "history": history}


async def _enrich_admin_appt(db: AsyncSession, appt: Appointment) -> AppointmentOut:
    """Load related entities for admin appointment view."""
    client_result = await db.execute(select(User).where(User.id == appt.client_id))
    client = client_result.scalar_one()
    barber_result = await db.execute(select(User).where(User.id == appt.barber_id))
    barber = barber_result.scalar_one()
    svc_result = await db.execute(select(Service).where(Service.id == appt.service_id))
    service = svc_result.scalar_one()
    return AppointmentOut(
        id=appt.id,
        client_id=appt.client_id,
        barber_id=appt.barber_id,
        service_id=appt.service_id,
        appointment_date=appt.appointment_date,
        start_time=appt.start_time,
        end_time=appt.end_time,
        status=appt.status,
        cancellation_reason=appt.cancellation_reason,
        created_at=appt.created_at,
        client_name=f"{client.first_name} {client.last_name or ''}".strip(),
        barber_name=f"{barber.first_name} {barber.last_name or ''}".strip(),
        service_name=service.name,
        service_duration=service.duration_minutes,
        service_price=service.price,
    )


@router.get("/appointments", response_model=list[AppointmentOut])
async def admin_list_appointments(
    barber_id: str | None = Query(None),
    service_id: str | None = Query(None),
    date_from: date_type | None = Query(None),
    date_to: date_type | None = Query(None),
    status: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """List all appointments with optional filters (admin only)."""
    query = select(Appointment).order_by(
        Appointment.appointment_date.desc(), Appointment.start_time.desc()
    )

    if barber_id:
        query = query.where(Appointment.barber_id == barber_id)
    if service_id:
        query = query.where(Appointment.service_id == service_id)
    if date_from:
        query = query.where(Appointment.appointment_date >= date_from)
    if date_to:
        query = query.where(Appointment.appointment_date <= date_to)
    if status:
        query = query.where(Appointment.status == status)

    result = await db.execute(query)
    appointments = result.scalars().all()

    return [await _enrich_admin_appt(db, appt) for appt in appointments]


@router.get("/appointments/{appointment_id}", response_model=AppointmentOut)
async def admin_get_appointment(
    appointment_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Get single appointment details (admin only)."""
    result = await db.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    return await _enrich_admin_appt(db, appt)
