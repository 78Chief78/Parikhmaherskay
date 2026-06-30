from typing import Optional
import httpx

from app.config import settings


async def send_telegram_message(chat_id: str, text: str) -> bool:
    """Send a message via Telegram Bot API."""
    if not settings.TELEGRAM_BOT_TOKEN:
        return False

    url = f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text": text,
        "parse_mode": "HTML",
    }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=payload, timeout=10)
            return response.status_code == 200
    except Exception:
        return False


async def notify_appointment_created(
    client_telegram_id: Optional[str],
    barber_telegram_id: Optional[str],
    client_name: str,
    barber_name: str,
    service_name: str,
    appointment_date: str,
    start_time: str,
):
    """Send notifications about a new appointment."""
    msg = (
        f"💈 <b>Новая запись</b>\n\n"
        f"👤 Клиент: {client_name}\n"
        f"💇 Мастер: {barber_name}\n"
        f"💅 Услуга: {service_name}\n"
        f"📅 Дата: {appointment_date}\n"
        f"🕐 Время: {start_time}"
    )

    if client_telegram_id:
        await send_telegram_message(
            client_telegram_id,
            f"✅ Вы успешно записаны!\n\n{msg}"
        )

    if barber_telegram_id:
        await send_telegram_message(
            barber_telegram_id,
            f"📋 Новая запись!\n\n{msg}"
        )


async def notify_appointment_cancelled(
    client_telegram_id: Optional[str],
    barber_telegram_id: Optional[str],
    client_name: str,
    barber_name: str,
    service_name: str,
    appointment_date: str,
    start_time: str,
    cancelled_by: str = "client",
):
    """Send notifications about appointment cancellation."""
    msg = (
        f"❌ <b>Запись отменена</b>\n\n"
        f"👤 Клиент: {client_name}\n"
        f"💇 Мастер: {barber_name}\n"
        f"💅 Услуга: {service_name}\n"
        f"📅 Дата: {appointment_date}\n"
        f"🕐 Время: {start_time}\n"
        f"Отменил: {'клиент' if cancelled_by == 'client' else 'сотрудник'}"
    )

    if client_telegram_id and cancelled_by != "client":
        await send_telegram_message(client_telegram_id, msg)

    if barber_telegram_id and cancelled_by != "barber":
        await send_telegram_message(barber_telegram_id, msg)


async def notify_appointment_confirmed(
    client_telegram_id: Optional[str],
    barber_name: str,
    service_name: str,
    appointment_date: str,
    start_time: str,
):
    """Send notification about appointment confirmation."""
    if client_telegram_id:
        msg = (
            f"✅ <b>Запись подтверждена!</b>\n\n"
            f"💇 Мастер: {barber_name}\n"
            f"💅 Услуга: {service_name}\n"
            f"📅 Дата: {appointment_date}\n"
            f"🕐 Время: {start_time}"
        )
        await send_telegram_message(client_telegram_id, msg)


async def send_reminder(
    user_telegram_id: Optional[str],
    role: str,
    barber_name: str,
    client_name: str,
    service_name: str,
    appointment_date: str,
    start_time: str,
):
    """Send a reminder about an upcoming appointment."""
    if not user_telegram_id:
        return

    if role == "client":
        msg = (
            f"⏰ <b>Напоминание о записи</b>\n\n"
            f"💇 Мастер: {barber_name}\n"
            f"💅 Услуга: {service_name}\n"
            f"📅 Дата: {appointment_date}\n"
            f"🕐 Время: {start_time}\n\n"
            f"До начала записи остался 1 час!"
        )
    else:
        msg = (
            f"⏰ <b>Напоминание о записи</b>\n\n"
            f"👤 Клиент: {client_name}\n"
            f"💅 Услуга: {service_name}\n"
            f"📅 Дата: {appointment_date}\n"
            f"🕐 Время: {start_time}\n\n"
            f"До начала записи остался 1 час!"
        )

    await send_telegram_message(user_telegram_id, msg)
