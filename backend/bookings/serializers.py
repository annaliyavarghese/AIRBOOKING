from django.db import transaction
from rest_framework import serializers
from flights.models import Flight
from flights.serializers import FlightSerializer
from .models import Booking


class BookingSerializer(serializers.ModelSerializer):
    flight_details = FlightSerializer(source="flight", read_only=True)

    class Meta:
        model = Booking
        fields = (
            "id",
            "booking_reference",
            "user",
            "flight",
            "flight_details",
            "passenger_name",
            "passenger_email",
            "seats",
            "total_price",
            "payment_status",
            "booking_status",
            "booked_at",
        )
        read_only_fields = (
            "id",
            "booking_reference",
            "user",
            "total_price",
            "payment_status",
            "booking_status",
            "booked_at",
        )


class BookingCreateSerializer(serializers.Serializer):
    flight_id = serializers.IntegerField()
    passenger_name = serializers.CharField(max_length=150)
    passenger_email = serializers.EmailField()
    seats = serializers.IntegerField(min_value=1, default=1)
    simulate_failure = serializers.BooleanField(default=False, required=False)

    def create(self, validated_data):
        user = self.context["request"].user
        flight_id = validated_data["flight_id"]
        seats = validated_data["seats"]
        simulate_failure = validated_data.get("simulate_failure", False)

        with transaction.atomic():
            try:
                flight = Flight.objects.select_for_update().get(pk=flight_id)
            except Flight.DoesNotExist:
                raise serializers.ValidationError({"flight_id": "Flight not found."})

            if flight.status == Flight.FlightStatus.CANCELLED:
                raise serializers.ValidationError({"flight_id": "Cannot book a cancelled flight."})

            if flight.available_seats < seats:
                raise serializers.ValidationError(
                    {"seats": f"Only {flight.available_seats} seat(s) available."}
                )

            total_price = flight.price * seats

            if simulate_failure:
                raise serializers.ValidationError(
                    {"payment": "Simulated payment failed. Please try again."}
                )

            flight.available_seats -= seats
            flight.save(update_fields=["available_seats"])

            booking = Booking.objects.create(
                user=user,
                flight=flight,
                passenger_name=validated_data["passenger_name"],
                passenger_email=validated_data["passenger_email"],
                seats=seats,
                total_price=total_price,
                payment_status=Booking.PaymentStatus.PAID,
                booking_status=Booking.BookingStatus.CONFIRMED,
            )
            return booking