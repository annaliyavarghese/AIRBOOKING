from django.contrib import admin

# Register your models here.
from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        "booking_reference",
        "user",
        "flight",
        "seats",
        "total_price",
        "payment_status",
        "booking_status",
        "booked_at",
    )
    list_filter = ("payment_status", "booking_status")
    search_fields = ("booking_reference", "user__username", "flight__flight_number")