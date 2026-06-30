from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from datetime import date as date_type, datetime, timedelta

from app.database import get_db
from app.models.user import User
from app.models.service import Service
from app.models.appointment import Appointment
from app.schemas.appointment import AppointmentOut, AppointmentCreate
from app.dependencies import require_client, require_barber, require_admin, require_staff, get_current_user
from app.services import create_appointment, can_cancel_appointment
from app.services.notification import (
    notify_appointment_created,
    notify_appointment_cancelled,
    notify_appointment_confirmed,
)

router = APIRouter()


def _enrich_appointment(appt: Appointment, client: User, barber: User, service: Service) -> AppointmentOut:
    """Create AppointmentOut with nested names."""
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


async def _load_appointment_details(db: AsyncSession, appt: Appointment) -> AppointmentOut:
    """Load related entities and return enriched AppointmentOut."""
    client_result = await db.execute(select(User).where(User.id == appt.client_id))
    client = client_result.scalar_one()
    barber_result = await db.execute(select(User).where(User.id == appt.barber_id))
    barber = barber_result.scalar_one()
    svc_result = await db.execute(select(Service).where(Service.id == appt.service_id))
    service = svc_result.scalar_one()
    return _enrich_appointment(appt, client, barber, service)


# ─── Client endpoints ───

@router.post("", response_model=AppointmentOut, status_code=201)
async def create_new_appointment(
    data: AppointmentCreate,
    user: User = Depends(require_client),
    db: AsyncSession = Depends(get_db),
):
    """Create a new appointment (client only)."""
    try:
        appt = await create_appointment(
            db=db,
            client_id=user.id,
            barber_id=data.barber_id,
            service_id=data.service_id,
            appointment_date=data.appointment_date,
            start_time=data.start_time,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Send notifications
    barber_result = await db.execute(select(User).where(User.id == data.barber_id))
    barber = barber_result.scalar_one()
    svc_result = await db.execute(select(Service).where(Service.id == data.service_id))
    service = svc_result.scalar_one()

    await notify_appointment_created(
        client_telegram_id=user.telegram_id,
        barber_telegram_id=barber.telegram_id,
        client_name=f"{user.first_name} {user.last_name or ''}".strip(),
        barber_name=f"{barber.first_name} {barber.last_name or ''}".strip(),
        service_name=service.name,
        appointment_date=str(appt.appointment_date),
        start_time=str(appt.start_time),
    )

    return await _load_appointment_details(db, appt)


@router.get("/my", response_model=list[AppointmentOut])
async def list_my_appointments(
    status_filter: str | None = Query(None, alias="status"),
    user: User = Depends(require_client),
    db: AsyncSession = Depends(get_db),
):
    """List current user's appointments. Optional filter: upcoming, past, cancelled."""
    today = datetime.now().date()
    now_time = datetime.now().time()

    query = select(Appointment).where(Appointment.client_id == user.id)

    if status_filter == "upcoming":
        query = query.where(
            or_(
                Appointment.appointment_date > today,
                and_(Appointment.appointment_date == today, Appointment.start_time >= now_time),
            )
        ).where(Appointment.status.in_(["pending", "confirmed"]))
    elif status_filter == "past":
        query = query.where(
            or_(
                Appointment.appointment_date < today,
                and_(Appointment.appointment_date == today, Appointment.start_time < now_time),
            )
        )
    elif status_filter == "cancelled":
        query = query.where(Appointment.status == "cancelled")
    # else: all appointments

    query = query.order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
    result = await db.execute(query)
    appointments = result.scalars().all()

    return [await _load_appointment_details(db, appt) for appt in appointments]


@router.delete("/{appointment_id}")
async def cancel_appointment(
    appointment_id: str,
    user: User = Depends(require_client),
    db: AsyncSession = Depends(get_db),
):
    """Cancel an appointment (client only, must be at least 1 hour before start)."""
    result = await db.execute(
        select(Appointment).where(
            and_(Appointment.id == appointment_id, Appointment.client_id == user.id)
        )
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    can_cancel, reason = await can_cancel_appointment(appt)
    if not can_cancel:
        raise HTTPException(status_code=400, detail=reason)

    appt.status = "cancelled"
    await db.flush()

    # Send notifications
    barber_result = await db.execute(select(User).where(User.id == appt.barber_id))
    barber = barber_result.scalar_one()
    svc_result = await db.execute(select(Service).where(Service.id == appt.service_id))
    service = svc_result.scalar_one()

    await notify_appointment_cancelled(
        client_telegram_id=user.telegram_id,
        barber_telegram_id=barber.telegram_id,
        client_name=f"{user.first_name} {user.last_name or ''}".strip(),
        barber_name=f"{barber.first_name} {barber.last_name or ''}".strip(),
        service_name=service.name,
        appointment_date=str(appt.appointment_date),
        start_time=str(appt.start_time),
        cancelled_by="client",
    )

    return {"detail": "Запись отменена"}


# ─── Barber endpoints ───

@router.get("/barber", response_model=list[AppointmentOut])
async def list_barber_appointments(
    date: date_type | None = Query(None),
    week: bool = Query(False),
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List barber's own appointments. Optional: filter by date or week."""
    query = select(Appointment).where(
        and_(
            Appointment.barber_id == user.id,
            Appointment.status.in_(["pending", "confirmed", "completed"]),
        )
    )

    if date:
        if week:
            # Get start of week (Monday)
            start_of_week = date - timedelta(days=date.weekday())
            end_of_week = start_of_week + timedelta(days=6)
            query = query.where(
                and_(
                    Appointment.appointment_date >= start_of_week,
                    Appointment.appointment_date <= end_of_week,
                )
            )
        else:
            query = query.where(Appointment.appointment_date == date)

    query = query.order_by(Appointment.appointment_date, Appointment.start_time)
    result = await db.execute(query)
    appointments = result.scalars().all()

    return [await _load_appointment_details(db, appt) for appt in appointments]


@router.put("/barber/{appointment_id}/confirm", response_model=AppointmentOut)
async def confirm_appointment(
    appointment_id: str,
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Confirm a pending appointment (barber/admin)."""
    result = await db.execute(
        select(Appointment).where(
            and_(Appointment.id == appointment_id, Appointment.barber_id == user.id)
        )
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    if appt.status != "pending":
        raise HTTPException(status_code=400, detail=f"Нельзя подтвердить запись со статусом '{appt.status}'")

    appt.status = "confirmed"
    await db.flush()

    # Notify client
    client_result = await db.execute(select(User).where(User.id == appt.client_id))
    client = client_result.scalar_one()
    svc_result = await db.execute(select(Service).where(Service.id == appt.service_id))
    service = svc_result.scalar_one()

    await notify_appointment_confirmed(
        client_telegram_id=client.telegram_id,
        barber_name=f"{user.first_name} {user.last_name or ''}".strip(),
        service_name=service.name,
        appointment_date=str(appt.appointment_date),
        start_time=str(appt.start_time),
    )

    return await _load_appointment_details(db, appt)


@router.put("/barber/{appointment_id}/reject", response_model=AppointmentOut)
async def reject_appointment(
    appointment_id: str,
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Reject a pending appointment (barber/admin)."""
    result = await db.execute(
        select(Appointment).where(
            and_(Appointment.id == appointment_id, Appointment.barber_id == user.id)
        )
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    if appt.status != "pending":
        raise HTTPException(status_code=400, detail=f"Нельзя отклонить запись со статусом '{appt.status}'")

    appt.status = "cancelled"
    appt.cancellation_reason = "Отклонено мастером"
    await db.flush()

    # Notify client
    client_result = await db.execute(select(User).where(User.id == appt.client_id))
    client = client_result.scalar_one()
    svc_result = await db.execute(select(Service).where(Service.id == appt.service_id))
    service = svc_result.scalar_one()

    await notify_appointment_cancelled(
        client_telegram_id=client.telegram_id,
        barber_telegram_id=user.telegram_id,
        client_name=f"{client.first_name} {client.last_name or ''}".strip(),
        barber_name=f"{user.first_name} {user.last_name or ''}".strip(),
        service_name=service.name,
        appointment_date=str(appt.appointment_date),
        start_time=str(appt.start_time),
        cancelled_by="barber",
    )

    return await _load_appointment_details(db, appt)


@router.put("/barber/{appointment_id}/complete", response_model=AppointmentOut)
async def complete_appointment(
    appointment_id: str,
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark an appointment as completed (barber/admin)."""
    result = await db.execute(
        select(Appointment).where(
            and_(Appointment.id == appointment_id, Appointment.barber_id == user.id)
        )
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    if appt.status not in ("pending", "confirmed"):
        raise HTTPException(status_code=400, detail=f"Нельзя завершить запись со статусом '{appt.status}'")

    appt.status = "completed"
    await db.flush()

    return await _load_appointment_details(db, appt)


# ─── Admin endpoints ───

@router.get("/admin", response_model=list[AppointmentOut])
async def list_all_appointments(
    barber_id: str | None = Query(None),
    service_id: str | None = Query(None),
    date_from: date_type | None = Query(None),
    date_to: date_type | None = Query(None),
    status_filter: str | None = Query(None, alias="status"),
    _=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """List all appointments with filters (admin only)."""
    query = select(Appointment)

    if barber_id:
        query = query.where(Appointment.barber_id == barber_id)
    if service_id:
        query = query.where(Appointment.service_id == service_id)
    if date_from:
        query = query.where(Appointment.appointment_date >= date_from)
    if date_to:
        query = query.where(Appointment.appointment_date <= date_to)
    if status_filter:
        query = query.where(Appointment.status == status_filter)

    query = query.order_by(Appointment.appointment_date.desc(), Appointment.start_time)
    result = await db.execute(query)
    appointments = result.scalars().all()

    return [await _load_appointment_details(db, appt) for appt in appointments]


@router.get("/admin/{appointment_id}", response_model=AppointmentOut)
async def get_appointment_detail(
    appointment_id: str,
    _=Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Get appointment details (admin only)."""
    result = await db.execute(select(Appointment).where(Appointment.id == appointment_id))
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    return await _load_appointment_details(db, appt)
