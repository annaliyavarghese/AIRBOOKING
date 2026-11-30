from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail


@shared_task
def send_account_activated_email(username, email):
    subject = "Your AirBooking Account is Activated"
    message = (
        f"Hello {username},\n\n"
        "Your AirBooking account has been approved by the admin and is now activated.\n"
        "You can now log in and book flights.\n\n"
        "Regards,\nAirBooking Team"
    )
    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=False,
    )
    return f"Activation email sent to {email}"