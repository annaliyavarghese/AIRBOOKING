from django.db import models

# Create your models here.
from django.db import models


class Flight(models.Model):
    class FlightStatus(models.TextChoices):
        ON_TIME = "on_time", "On-time"
        DELAYED = "delayed", "Delayed"
        CANCELLED = "cancelled", "Cancelled"
        LANDED = "landed", "Landed"

    flight_number = models.CharField(max_length=20, unique=True)
    airline = models.CharField(max_length=100)
    origin = models.CharField(max_length=100, help_text="Departure airport code or city (e.g., COK)")
    destination = models.CharField(max_length=100, help_text="Arrival airport code or city (e.g., DXB)")
    departure_time = models.DateTimeField()
    arrival_time = models.DateTimeField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    total_seats = models.PositiveIntegerField(default=100)
    available_seats = models.PositiveIntegerField(default=100)
    status = models.CharField(
        max_length=20,
        choices=FlightStatus.choices,
        default=FlightStatus.ON_TIME,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["departure_time"]

    def __str__(self):
        return f"{self.flight_number} ({self.origin} -> {self.destination})"