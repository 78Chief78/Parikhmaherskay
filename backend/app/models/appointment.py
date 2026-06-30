from sqlalchemy import String, Integer, Boolean, DateTime, ForeignKey, Text, func, Date, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime, date as date_type, time as time_type

from app.database import Base
from app.models.user import generate_uuid


class StaffService(Base):
    __tablename__ = "staff_services"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    service_id: Mapped[str] = mapped_column(String(36), ForeignKey("services.id"))

    user: Mapped["User"] = relationship(back_populates="staff_services")
    service: Mapped["Service"] = relationship(back_populates="staff_services")


class WorkingHours(Base):
    __tablename__ = "working_hours"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    day_of_week: Mapped[int] = mapped_column(Integer)  # 0=Mon..6=Sun
    start_time: Mapped[time_type] = mapped_column(Time)
    end_time: Mapped[time_type] = mapped_column(Time)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    user: Mapped["User"] = relationship(back_populates="working_hours")


class BufferSetting(Base):
    __tablename__ = "buffer_settings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)  # NULL = global
    buffer_minutes: Mapped[int] = mapped_column(Integer, default=10)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Appointment(Base):
    __tablename__ = "appointments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    client_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    barber_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    service_id: Mapped[str] = mapped_column(String(36), ForeignKey("services.id"))
    appointment_date: Mapped[date_type] = mapped_column(Date)
    start_time: Mapped[time_type] = mapped_column(Time)
    end_time: Mapped[time_type] = mapped_column(Time)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending, confirmed, cancelled, completed
    cancellation_reason: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    client: Mapped["User"] = relationship(back_populates="appointments_as_client", foreign_keys=[client_id])
    barber: Mapped["User"] = relationship(back_populates="appointments_as_barber", foreign_keys=[barber_id])
    service: Mapped["Service"] = relationship(back_populates="appointments")


class BarberNote(Base):
    __tablename__ = "barber_notes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    client_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    barber_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    client: Mapped["User"] = relationship(back_populates="barber_notes_about", foreign_keys=[client_id])
    barber: Mapped["User"] = relationship(back_populates="barber_notes_written", foreign_keys=[barber_id])
