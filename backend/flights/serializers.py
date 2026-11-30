from rest_framework import serializers
from .models import Flight


class FlightSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Flight
        fields = (
            "id",
            "flight_number",
            "airline",
            "origin",
            "destination",
            "departure_time",
            "arrival_time",
            "price",
            "total_seats",
            "available_seats",
            "status",
            "status_display",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        total = attrs.get("total_seats", getattr(self.instance, "total_seats", None))
        available = attrs.get("available_seats", getattr(self.instance, "available_seats", None))
        departure = attrs.get("departure_time", getattr(self.instance, "departure_time", None))
        arrival = attrs.get("arrival_time", getattr(self.instance, "arrival_time", None))

        if total is not None and available is not None and available > total:
            raise serializers.ValidationError(
                {"available_seats": "Available seats cannot exceed total seats."}
            )
        if departure and arrival and arrival <= departure:
            raise serializers.ValidationError(
                {"arrival_time": "Arrival time must be after departure time."}
            )
        return attrs


class FlightStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Flight
        fields = ("status",)