"""
Seed script to initialize database with roles and a default admin account.

Usage:
    cd backend && python -m app.seed
"""
import asyncio
from datetime import time as time_type
from sqlalchemy import select

from app.database import engine, async_session_factory, Base, init_db
from app.models import Role, User
from app.utils import hash_password


ROLES = [
    ("client", "Клиент"),
    ("barber", "Парикмахер (сотрудник)"),
    ("admin", "Администратор"),
]

DEFAULT_ADMIN = {
    "email": "admin@parikhmaherskay.ru",
    "password": "admin123",  # Change this immediately!
    "first_name": "Админ",
    "last_name": "Системы",
}


async def seed():
    await init_db()

    async with async_session_factory() as session:
        # Seed roles
        for name, description in ROLES:
            result = await session.execute(select(Role).where(Role.name == name))
            if not result.scalar_one_or_none():
                session.add(Role(name=name, description=description))
                print(f"  [+] Role '{name}' created")
            else:
                print(f"  [=] Role '{name}' already exists")

        await session.flush()

        # Seed default admin
        result = await session.execute(select(User).where(User.email == DEFAULT_ADMIN["email"]))
        if not result.scalar_one_or_none():
            admin = User(
                email=DEFAULT_ADMIN["email"],
                password_hash=hash_password(DEFAULT_ADMIN["password"]),
                first_name=DEFAULT_ADMIN["first_name"],
                last_name=DEFAULT_ADMIN["last_name"],
                role="admin",
            )
            session.add(admin)
            print(f"  [+] Admin '{DEFAULT_ADMIN['email']}' created (password: {DEFAULT_ADMIN['password']})")
        else:
            print(f"  [=] Admin '{DEFAULT_ADMIN['email']}' already exists")

        await session.commit()
        print("\n[OK] Database initialized!")


async def seed_demo():
    """Seed demo data: barber + categories + services."""
    from app.models import ServiceCategory, Service, StaffService, WorkingHours

    await init_db()

    async with async_session_factory() as session:
        # Create barber
        result = await session.execute(select(User).where(User.email == "ivan@barber.ru"))
        if not result.scalar_one_or_none():
            barber = User(
                email="ivan@barber.ru",
                password_hash=hash_password("pass123"),
                first_name="Ivan",
                last_name="Petrov",
                phone="+79001234567",
                role="barber",
            )
            session.add(barber)
            await session.flush()
            print("[+] Barber 'ivan@barber.ru' created (password: pass123)")

            # Category
            cat = ServiceCategory(name="Haircuts", sort_order=1)
            session.add(cat)
            await session.flush()

            # Services
            svc1 = Service(category_id=cat.id, name="Muzhskaya strizhka", duration_minutes=30, price=1500)
            svc2 = Service(category_id=cat.id, name="Zhenskaya strizhka", duration_minutes=45, price=2000)
            svc3 = Service(category_id=cat.id, name="Detskaya strizhka", duration_minutes=20, price=800)
            session.add_all([svc1, svc2, svc3])
            await session.flush()

            # Assign services to barber
            for svc in [svc1, svc2, svc3]:
                session.add(StaffService(user_id=barber.id, service_id=svc.id))

            # Working hours: Mon-Fri 09:00-18:00
            for day in range(5):
                session.add(WorkingHours(user_id=barber.id, day_of_week=day, start_time=time_type(9, 0), end_time=time_type(18, 0)))

            await session.commit()
            print("[+] Demo services and schedule created")
        else:
            print("[=] Demo barber already exists")


if __name__ == "__main__":
    asyncio.run(seed())
