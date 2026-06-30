from sqlalchemy import String, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime
import uuid

from app.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


class Role(Base):
    __tablename__ = "roles"

    name: Mapped[str] = mapped_column(String(20), primary_key=True)  # client, barber, admin
    description: Mapped[str] = mapped_column(String(100), nullable=True)

    users: Mapped[list["User"]] = relationship(back_populates="role_obj")


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100), nullable=True)
    phone: Mapped[str] = mapped_column(String(20), nullable=True)
    role: Mapped[str] = mapped_column(String(20), ForeignKey("roles.name"), default="client")
    telegram_id: Mapped[str] = mapped_column(String(50), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    role_obj: Mapped["Role"] = relationship(back_populates="users")
    staff_services: Mapped[list["StaffService"]] = relationship(back_populates="user")
    working_hours: Mapped[list["WorkingHours"]] = relationship(back_populates="user")
    barber_notes_written: Mapped[list["BarberNote"]] = relationship(
        back_populates="barber",
        foreign_keys="BarberNote.barber_id",
    )
    barber_notes_about: Mapped[list["BarberNote"]] = relationship(
        back_populates="client",
        foreign_keys="BarberNote.client_id",
    )
    appointments_as_client: Mapped[list["Appointment"]] = relationship(
        back_populates="client",
        foreign_keys="Appointment.client_id",
    )
    appointments_as_barber: Mapped[list["Appointment"]] = relationship(
        back_populates="barber",
        foreign_keys="Appointment.barber_id",
    )
