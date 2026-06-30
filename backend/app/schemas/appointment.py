from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date as date_type, time as time_type


class StaffServiceOut(BaseModel):
    id: str
    service_id: str
    service_name: Optional[str] = None
    service_price: Optional[float] = None

    model_config = {"from_attributes": True}


class BarberOut(BaseModel):
    id: str
    first_name: str
    last_name: Optional[str] = None
    services: list[StaffServiceOut] = []

    model_config = {"from_attributes": True}


class StaffCreate(BaseModel):
    email: str
    password: str
    first_name: str
    last_name: Optional[str] = None
    phone: Optional[str] = None


class StaffUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None


class StaffServiceAssignment(BaseModel):
    service_ids: list[str]


class WorkingHoursOut(BaseModel):
    id: str
    day_of_week: int
    start_time: time_type
    end_time: time_type
    is_active: bool

    model_config = {"from_attributes": True}


class WorkingHoursUpdate(BaseModel):
    hours: list["WorkingHoursItem"]


class WorkingHoursItem(BaseModel):
    day_of_week: int
    start_time: time_type
    end_time: time_type
    is_active: bool = True


class BufferSettingOut(BaseModel):
    id: str
    user_id: Optional[str] = None
    buffer_minutes: int
    created_at: datetime

    model_config = {"from_attributes": True}


class BufferSettingUpdate(BaseModel):
    buffer_minutes: int


class AppointmentOut(BaseModel):
    id: str
    client_id: str
    barber_id: str
    service_id: str
    appointment_date: date_type
    start_time: time_type
    end_time: time_type
    status: str
    cancellation_reason: Optional[str] = None
    created_at: datetime

    # Optional nested objects
    client_name: Optional[str] = None
    barber_name: Optional[str] = None
    service_name: Optional[str] = None
    service_duration: Optional[int] = None
    service_price: Optional[float] = None

    model_config = {"from_attributes": True}


class AppointmentCreate(BaseModel):
    service_id: str
    barber_id: str
    appointment_date: date_type
    start_time: time_type


class TimeSlotOut(BaseModel):
    start_time: time_type
    end_time: time_type
    available: bool = True


class BarberNoteOut(BaseModel):
    id: str
    client_id: str
    barber_id: str
    content: str
    created_at: datetime
    client_name: Optional[str] = None

    model_config = {"from_attributes": True}


class BarberNoteCreate(BaseModel):
    client_id: str
    content: str


class BarberNoteUpdate(BaseModel):
    content: str
