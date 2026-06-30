from pydantic import BaseModel
from typing import Optional


class CategoryOut(BaseModel):
    id: str
    name: str
    sort_order: int
    is_active: bool

    model_config = {"from_attributes": True}


class CategoryCreate(BaseModel):
    name: str
    sort_order: Optional[int] = 0
    is_active: Optional[bool] = True


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    sort_order: Optional[int] = None
    is_active: Optional[bool] = None


class ServiceOut(BaseModel):
    id: str
    category_id: str
    name: str
    description: Optional[str] = None
    duration_minutes: int
    price: float
    is_active: bool
    category: Optional[CategoryOut] = None

    model_config = {"from_attributes": True}


class ServiceCreate(BaseModel):
    category_id: str
    name: str
    description: Optional[str] = None
    duration_minutes: int
    price: float
    is_active: Optional[bool] = True


class ServiceUpdate(BaseModel):
    category_id: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    duration_minutes: Optional[int] = None
    price: Optional[float] = None
    is_active: Optional[bool] = None
