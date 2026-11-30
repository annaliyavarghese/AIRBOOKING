from django.contrib import admin

# Register your models here.
from django.contrib import admin
from .models import Flight


@admin.register(Flight)
class FlightAdmin(admin.ModelAdmin):
    list_display = (
        "flight_number",
        "airline",
        "origin",
        "destination",
        "departure_time",
        "price",
        "available_seats",
        "status",
    )
    list_filter = ("status", "origin", "destination", "airline")
    search_fields = ("flight_number", "airline", "origin", "destination")