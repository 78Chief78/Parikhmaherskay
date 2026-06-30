from datetime import date as date_type, time as time_type, datetime, timedelta
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.appointment import Appointment, WorkingHours, BufferSetting
from app.models.user import User
from app.config import settings


async def get_buffer_minutes(db: AsyncSession, barber_id: str) -> int:
    """Get buffer minutes for a specific barber, falling back to global setting."""
    # Check barber-specific buffer
    result = await db.execute(
        select(BufferSetting).where(
            BufferSetting.user_id == barber_id
        )
    )
    barber_buffer = result.scalar_one_or_none()
    if barber_buffer:
        return barber_buffer.buffer_minutes

    # Check global buffer
    result = await db.execute(
        select(BufferSetting).where(
            BufferSetting.user_id.is_(None)
        )
    )
    global_buffer = result.scalar_one_or_none()
    if global_buffer:
        return global_buffer.buffer_minutes

    return settings.DEFAULT_BUFFER_MINUTES


async def get_working_hours(db: AsyncSession, barber_id: str, day_of_week: int) -> Optional[WorkingHours]:
    """Get working hours for a barber on a specific day of week."""
    result = await db.execute(
        select(WorkingHours).where(
            and_(
                WorkingHours.user_id == barber_id,
                WorkingHours.day_of_week == day_of_week,
                WorkingHours.is_active == True,
            )
        )
    )
    return result.scalar_one_or_none()


async def get_appointments_for_date(
    db: AsyncSession, barber_id: str, appointment_date: date_type
) -> list[Appointment]:
    """Get all active appointments for a barber on a specific date."""
    result = await db.execute(
        select(Appointment).where(
            and_(
                Appointment.barber_id == barber_id,
                Appointment.appointment_date == appointment_date,
                Appointment.status.in_(["pending", "confirmed"]),
            )
        )
    )
    return list(result.scalars().all())


async def calculate_available_slots(
    db: AsyncSession,
    barber_id: str,
    service_id: str,
    appointment_date: date_type,
) -> list[dict]:
    """
    Calculate available time slots for a given barber, service, and date.

    Logic:
    1. Get barber's working hours for the day of week
    2. Get all existing appointments for that date
    3. Get buffer time for the barber
    4. Get service duration
    5. Generate slots of service_duration length within working hours
    6. Filter out slots that overlap with existing appointments + buffer
    """
    from app.models.service import Service

    # Get service duration
    result = await db.execute(select(Service).where(Service.id == service_id))
    service = result.scalar_one_or_none()
    if not service:
        return []

    duration = service.duration_minutes

    # Get working hours
    day_of_week = appointment_date.weekday()
    wh = await get_working_hours(db, barber_id, day_of_week)
    if not wh:
        return []

    # Get buffer
    buffer_minutes = await get_buffer_minutes(db, barber_id)

    # Get existing appointments
    existing = await get_appointments_for_date(db, barber_id, appointment_date)

    # Generate all possible slots (every 15 minutes)
    slots = []
    slot_start = datetime.combine(appointment_date, wh.start_time)
    slot_end_day = datetime.combine(appointment_date, wh.end_time)

    interval = 15  # minutes between slot starts

    while slot_start + timedelta(minutes=duration) <= slot_end_day:
        slot_end = slot_start + timedelta(minutes=duration)

        # Check if this slot conflicts with any existing appointment
        is_available = True
        for appt in existing:
            appt_start = datetime.combine(apppt.appointment_date, appt.start_time)
            appt_end = datetime.combine(appt.appointment_date, appt.end_time)

            # Add buffer to existing appointment
            buffered_start = appt_start - timedelta(minutes=buffer_minutes)
            buffered_end = appt_end + timedelta(minutes=buffer_minutes)

            # Check overlap
            if slot_start < buffered_end and slot_end > buffered_start:
                is_available = False
                break

        slots.append({
            "start_time": slot_start.time(),
            "end_time": slot_end.time(),
            "available": is_available,
        })

        slot_start += timedelta(minutes=interval)

    return slots


async def create_appointment(
    db: AsyncSession,
    client_id: str,
    barber_id: str,
    service_id: str,
    appointment_date: date_type,
    start_time: time_type,
) -> Appointment:
    """
    Create a new appointment after validating the slot is available.
    Raises ValueError if the slot is not available.
    """
    from app.models.service import Service

    # Validate barber exists and is active
    result = await db.execute(
        select(User).where(and_(User.id == barber_id, User.role == "barber", User.is_active == True))
    )
    barber = result.scalar_one_or_none()
    if not barber:
        raise ValueError("Мастер не найден или неактивен")

    # Validate service exists
    result = await db.execute(select(Service).where(Service.id == service_id))
    service = result.scalar_one_or_none()
    if not service:
        raise ValueError("Услуга не найдена")

    # Calculate end time
    start_dt = datetime.combine(appointment_date, start_time)
    end_dt = start_dt + timedelta(minutes=service.duration_minutes)
    end_time = end_dt.time()

    # Validate slot availability
    available_slots = await calculate_available_slots(db, barber_id, service_id, appointment_date)
    slot_available = any(
        s["start_time"] == start_time and s["available"]
        for s in available_slots
    )
    if not slot_available:
        raise ValueError("Выбранное время недоступно")

    # Check if in the past
    now = datetime.now()
    if start_dt <= now:
        raise ValueError("Нельзя записаться на прошедшее время")

    # Check working hours
    day_of_week = appointment_date.weekday()
    wh = await get_working_hours(db, barber_id, day_of_week)
    if not wh:
        raise ValueError("Мастер не работает в этот день")

    if start_time < wh.start_time or end_time > wh.end_time:
        raise ValueError("Время вне рабочих часов мастера")

    appointment = Appointment(
        client_id=client_id,
        barber_id=barber_id,
        service_id=service_id,
        appointment_date=appointment_date,
        start_time=start_time,
        end_time=end_time,
        status="pending",
    )
    db.add(appointment)
    await db.flush()
    await db.refresh(appointment)
    return appointment


async def can_cancel_appointment(appointment: Appointment) -> tuple[bool, str]:
    """Check if an appointment can be cancelled (at least 1 hour before start)."""
    if appointment.status in ("cancelled", "completed"):
        return False, "Запись уже отменена или завершена"

    appt_datetime = datetime.combine(appointment.appointment_date, appointment.start_time)
    deadline = appt_datetime - timedelta(minutes=settings.CANCELLATION_DEADLINE_MINUTES)

    if datetime.now() > deadline:
        return False, f"Нельзя отменить позже чем за {settings.CANCELLATION_DEADLINE_MINUTES} минут до начала"

    return True, ""
