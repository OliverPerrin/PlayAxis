"""Optional contact form delivery. Never reports success for an unsent message."""

import smtplib
from email.message import EmailMessage

from fastapi import APIRouter, HTTPException

from app.core.config import settings
from app.schemas.contact import ContactRequest

router = APIRouter()


def compose(body: ContactRequest) -> EmailMessage:
    subject = body.subject.replace("\r", " ").replace("\n", " ")
    message = EmailMessage()
    message["Subject"] = f"PlayAxis: {subject}"
    message["From"] = settings.CONTACT_SENDER_EMAIL
    message["To"] = settings.CONTACT_RECIPIENT_EMAIL
    message["Reply-To"] = body.email
    message.set_content(f"From: {body.name} <{body.email}>\n\n{body.message}")
    return message


@router.post("")
def send_message(body: ContactRequest):
    configured = (
        settings.SMTP_HOST
        and settings.CONTACT_SENDER_EMAIL
        and settings.CONTACT_SENDER_PASSWORD
        and settings.CONTACT_RECIPIENT_EMAIL
    )
    if not configured:
        raise HTTPException(
            503,
            "Email delivery is not configured. Use the email draft on the Contact page.",
        )
    try:
        with smtplib.SMTP(
            settings.SMTP_HOST, settings.SMTP_PORT or 587, timeout=15
        ) as smtp:
            smtp.starttls()
            smtp.login(settings.CONTACT_SENDER_EMAIL, settings.CONTACT_SENDER_PASSWORD)
            smtp.send_message(compose(body))
    except (OSError, smtplib.SMTPException) as exc:
        raise HTTPException(
            502,
            "The email provider did not accept your message. Please use your email app.",
        ) from exc
    return {
        "accepted": True,
        "detail": "The mail provider accepted the message. Final delivery is not confirmed.",
    }
