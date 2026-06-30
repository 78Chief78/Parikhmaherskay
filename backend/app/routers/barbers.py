from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from datetime import date as date_type

from app.database import get_db
from app.models.user import User
from app.models.service import Service
from app.models.appointment import StaffService, WorkingHours
from app.schemas.appointment import (
    BarberOut,
    StaffServiceOut,
    StaffCreate,
    StaffUpdate,
    StaffServiceAssignment,
    WorkingHoursOut,
    WorkingHoursItem,
    BufferSettingOut,
    BufferSettingUpdate,
    TimeSlotOut,
)
from app.dependencies import require_client, require_admin, require_staff, require_any, get_current_user, get_optional_user
from app.utils import hash_password
from app.models.appointment import BufferSetting
from app.services import calculate_available_slots

router = APIRouter()


# ─── Public endpoints ───

@router.get("/barbers", response_model=list[BarberOut])
async def list_barbers(
    service_id: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List all active barbers, optionally filtered by service (public)."""
    query = select(User).where(and_(User.role == "barber", User.is_active == True))
    result = await db.execute(query)
    barbers = result.scalars().all()

    barber_list = []
    for barber in barbers:
        # Get barber's services
        ss_result = await db.execute(
            select(StaffService).where(StaffService.user_id == barber.id)
        )
        staff_services = ss_result.scalars().all()

        services_out = []
        for ss in staff_services:
            svc_result = await db.execute(select(Service).where(Service.id == ss.service_id))
            svc = svc_result.scalar_one_or_none()
            if svc and svc.is_active:
                if service_id and svc.id != service_id:
                    continue
                services_out.append(StaffServiceOut(
                    id=ss.id,
                    service_id=svc.id,
                    service_name=svc.name,
                    service_price=svc.price,
                ))

        # If filtering by service and barber doesn't have it, skip
        if service_id and not services_out:
            continue

        barber_list.append(BarberOut(
            id=barber.id,
            first_name=barber.first_name,
            last_name=barber.last_name,
            services=services_out,
        ))

    return barber_list


@router.get("/barbers/{barber_id}", response_model=BarberOut)
async def get_barber(
    barber_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get barber profile with services (public)."""
    result = await db.execute(
        select(User).where(and_(User.id == barber_id, User.role == "barber", User.is_active == True))
    )
    barber = result.scalar_one_or_none()
    if not barber:
        raise HTTPException(status_code=404, detail="Мастер не найден")

    ss_result = await db.execute(
        select(StaffService).where(StaffService.user_id == barber.id)
    )
    staff_services = ss_result.scalars().all()

    services_out = []
    for ss in staff_services:
        svc_result = await db.execute(select(Service).where(Service.id == ss.service_id))
        svc = svc_result.scalar_one_or_none()
        if svc and svc.is_active:
            services_out.append(StaffServiceOut(
                id=ss.id,
                service_id=svc.id,
                service_name=svc.name,
                service_price=svc.price,
            ))

    return BarberOut(
        id=barber.id,
        first_name=barber.first_name,
        last_name=barber.last_name,
        services=services_out,
    )


@router.get("/barbers/{barber_id}/working-hours", response_model=list[WorkingHoursOut])
async def get_barber_working_hours(
    barber_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get barber's working hours schedule (public)."""
    result = await db.execute(
        select(WorkingHours).where(WorkingHours.user_id == barber_id)
    )
    return result.scalars().all()


@router.get("/barbers/{barber_id}/available-slots", response_model=list[TimeSlotOut])
async def get_available_slots(
    barber_id: str,
    date: date_type = Query(...),
    service_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    _=Depends(require_client),
):
    """Get available time slots for a barber on a specific date for a service."""
    slots = await calculate_available_slots(db, barber_id, service_id, date)
    return [TimeSlotOut(**slot) for slot in slots]


# ─── Barber endpoints ───

@router.put("/barber/working-hours", response_model=list[WorkingHoursOut])
async def update_my_working_hours(
    data: list[WorkingHoursItem],
    user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update barber's own working hours."""
    if user.role not in ("barber", "admin"):
        raise HTTPException(status_code=403, detail="Только сотрудники могут управлять расписанием")

    # Remove existing working hours
    result = await db.execute(select(WorkingHours).where(WorkingHours.user_id == user.id))
    for wh in result.scalars().all():
        await db.delete(wh)

    # Create new ones
    new_hours = []
    for item in data:
        wh = WorkingHours(
            user_id=user.id,
            day_of_week=item.day_of_week,
            start_time=item.start_time,
            end_time=item.end_time,
            is_active=item.is_active,
        )
        db.add(wh)
        new_hours.append(wh)

    await db.flush()
    for wh in new_hours:
        await db.refresh(wh)
    return new_hours


# ─── Admin endpoints ───

@router.get("/admin/staff", response_model=list[BarberOut])
async def list_all_staff(
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """List all staff members including inactive (admin only)."""
    result = await db.execute(select(User).where(User.role == "barber"))
    barbers = result.scalars().all()

    barber_list = []
    for barber in barbers:
        ss_result = await db.execute(
            select(StaffService).where(StaffService.user_id == barber.id)
        )
        staff_services = ss_result.scalars().all()

        services_out = []
        for ss in staff_services:
            svc_result = await db.execute(select(Service).where(Service.id == ss.service_id))
            svc = svc_result.scalar_one_or_none()
            if svc:
                services_out.append(StaffServiceOut(
                    id=ss.id,
                    service_id=svc.id,
                    service_name=svc.name,
                    service_price=svc.price,
                ))

        barber_list.append(BarberOut(
            id=barber.id,
            first_name=barber.first_name,
            last_name=barber.last_name,
            services=services_out,
        ))

    return barber_list


@router.post("/admin/staff", response_model=BarberOut, status_code=201)
async def create_staff(
    data: StaffCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Create a new staff member (admin only)."""
    # Check email uniqueness
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Пользователь с таким email уже существует")

    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        first_name=data.first_name,
        last_name=data.last_name,
        phone=data.phone,
        role="barber",
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)

    return BarberOut(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        services=[],
    )


@router.put("/admin/staff/{user_id}", response_model=BarberOut)
async def update_staff(
    user_id: str,
    data: StaffUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Update a staff member (admin only)."""
    result = await db.execute(
        select(User).where(and_(User.id == user_id, User.role == "barber"))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    if data.first_name is not None:
        user.first_name = data.first_name
    if data.last_name is not None:
        user.last_name = data.last_name
    if data.phone is not None:
        user.phone = data.phone
    if data.is_active is not None:
        user.is_active = data.is_active

    await db.flush()
    await db.refresh(user)

    return BarberOut(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        services=[],
    )


@router.delete("/admin/staff/{user_id}")
async def delete_staff(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Deactivate a staff member (admin only)."""
    result = await db.execute(
        select(User).where(and_(User.id == user_id, User.role == "barber"))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    user.is_active = False
    await db.flush()
    return {"detail": "Сотрудник деактивирован"}


@router.put("/admin/staff/{user_id}/services")
async def assign_services_to_staff(
    user_id: str,
    data: StaffServiceAssignment,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Assign services to a staff member (admin only)."""
    result = await db.execute(
        select(User).where(and_(User.id == user_id, User.role == "barber"))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")

    # Remove existing assignments
    ss_result = await db.execute(
        select(StaffService).where(StaffService.user_id == user_id)
    )
    for ss in ss_result.scalars().all():
        await db.delete(ss)

    # Create new assignments
    for service_id in data.service_ids:
        # Validate service exists
        svc_result = await db.execute(select(Service).where(Service.id == service_id))
        if not svc_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail=f"Услуга {service_id} не найдена")

        ss = StaffService(user_id=user_id, service_id=service_id)
        db.add(ss)

    await db.flush()
    return {"detail": f"Назначено {len(data.service_ids)} услуг"}


@router.get("/admin/buffer-settings", response_model=list[BufferSettingOut])
async def list_buffer_settings(
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """List all buffer settings (admin only)."""
    result = await db.execute(select(BufferSetting))
    return result.scalars().all()


@router.put("/admin/buffer-settings", response_model=BufferSettingOut)
async def update_global_buffer(
    data: BufferSettingUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Update global buffer setting (admin only)."""
    result = await db.execute(
        select(BufferSetting).where(BufferSetting.user_id.is_(None))
    )
    setting = result.scalar_one_or_none()

    if setting:
        setting.buffer_minutes = data.buffer_minutes
    else:
        setting = BufferSetting(user_id=None, buffer_minutes=data.buffer_minutes)
        db.add(setting)

    await db.flush()
    await db.refresh(setting)
    return setting


@router.put("/admin/buffer-settings/{barber_id}", response_model=BufferSettingOut)
async def update_barber_buffer(
    barber_id: str,
    data: BufferSettingUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Update buffer setting for a specific barber (admin only)."""
    result = await db.execute(
        select(BufferSetting).where(BufferSetting.user_id == barber_id)
    )
    setting = result.scalar_one_or_none()

    if setting:
        setting.buffer_minutes = data.buffer_minutes
    else:
        setting = BufferSetting(user_id=barber_id, buffer_minutes=data.buffer_minutes)
        db.add(setting)

    await db.flush()
    await db.refresh(setting)
    return setting
