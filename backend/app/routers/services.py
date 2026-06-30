from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.service import Service, ServiceCategory
from app.schemas.service import (
    ServiceOut,
    ServiceCreate,
    ServiceUpdate,
    CategoryOut,
    CategoryCreate,
    CategoryUpdate,
)
from app.dependencies import require_client, require_admin, require_any, get_optional_user

router = APIRouter()


# ─── Public endpoints (no auth required) ───

@router.get("/categories", response_model=list[CategoryOut])
async def list_categories(
    db: AsyncSession = Depends(get_db),
):
    """List all active service categories (public)."""
    result = await db.execute(
        select(ServiceCategory)
        .where(ServiceCategory.is_active == True)
        .order_by(ServiceCategory.sort_order)
    )
    return result.scalars().all()


@router.get("/services", response_model=list[ServiceOut])
async def list_services(
    category_id: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List all active services, optionally filtered by category (public)."""
    query = select(Service).where(Service.is_active == True)
    if category_id:
        query = query.where(Service.category_id == category_id)
    query = query.order_by(Service.name)

    result = await db.execute(query)
    services = result.scalars().all()

    # Eagerly load categories
    for svc in services:
        await db.refresh(svc, ["category"])

    return services


@router.get("/services/{service_id}", response_model=ServiceOut)
async def get_service(
    service_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get service details by ID (public)."""
    result = await db.execute(select(Service).where(Service.id == service_id))
    service = result.scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=404, detail="Услуга не найдена")
    await db.refresh(service, ["category"])
    return service


# ─── Admin endpoints ───

@router.post("/admin/services", response_model=ServiceOut, status_code=201)
async def create_service(
    data: ServiceCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Create a new service (admin only)."""
    # Validate category exists
    result = await db.execute(select(ServiceCategory).where(ServiceCategory.id == data.category_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Категория не найдена")

    service = Service(
        category_id=data.category_id,
        name=data.name,
        description=data.description,
        duration_minutes=data.duration_minutes,
        price=data.price,
        is_active=data.is_active,
    )
    db.add(service)
    await db.flush()
    await db.refresh(service, ["category"])
    return service


@router.put("/admin/services/{service_id}", response_model=ServiceOut)
async def update_service(
    service_id: str,
    data: ServiceUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Update a service (admin only)."""
    result = await db.execute(select(Service).where(Service.id == service_id))
    service = result.scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=404, detail="Услуга не найдена")

    if data.category_id is not None:
        cat_result = await db.execute(select(ServiceCategory).where(ServiceCategory.id == data.category_id))
        if not cat_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Категория не найдена")
        service.category_id = data.category_id
    if data.name is not None:
        service.name = data.name
    if data.description is not None:
        service.description = data.description
    if data.duration_minutes is not None:
        service.duration_minutes = data.duration_minutes
    if data.price is not None:
        service.price = data.price
    if data.is_active is not None:
        service.is_active = data.is_active

    await db.flush()
    await db.refresh(service, ["category"])
    return service


@router.delete("/admin/services/{service_id}")
async def delete_service(
    service_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Soft-delete a service (admin only)."""
    result = await db.execute(select(Service).where(Service.id == service_id))
    service = result.scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=404, detail="Услуга не найдена")

    service.is_active = False
    await db.flush()
    return {"detail": "Услуга деактивирована"}


@router.get("/admin/categories", response_model=list[CategoryOut])
async def list_all_categories(
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """List all categories including inactive (admin only)."""
    result = await db.execute(select(ServiceCategory).order_by(ServiceCategory.sort_order))
    return result.scalars().all()


@router.post("/admin/categories", response_model=CategoryOut, status_code=201)
async def create_category(
    data: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Create a new service category (admin only)."""
    category = ServiceCategory(
        name=data.name,
        sort_order=data.sort_order,
        is_active=data.is_active,
    )
    db.add(category)
    await db.flush()
    await db.refresh(category)
    return category


@router.put("/admin/categories/{category_id}", response_model=CategoryOut)
async def update_category(
    category_id: str,
    data: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Update a category (admin only)."""
    result = await db.execute(select(ServiceCategory).where(ServiceCategory.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Категория не найдена")

    if data.name is not None:
        category.name = data.name
    if data.sort_order is not None:
        category.sort_order = data.sort_order
    if data.is_active is not None:
        category.is_active = data.is_active

    await db.flush()
    await db.refresh(category)
    return category


@router.delete("/admin/categories/{category_id}")
async def delete_category(
    category_id: str,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_admin),
):
    """Soft-delete a category (admin only)."""
    result = await db.execute(select(ServiceCategory).where(ServiceCategory.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(status_code=404, detail="Категория не найдена")

    category.is_active = False
    await db.flush()
    return {"detail": "Категория деактивирована"}
