from django.shortcuts import render

# Create your views here.
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from flights.models import Flight
from .models import Booking
from .serializers import BookingCreateSerializer, BookingSerializer

User = get_user_model()


class BookingListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        bookings = Booking.objects.filter(user=request.user).select_related("flight")
        serializer = BookingSerializer(bookings, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = BookingCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        booking = serializer.save()
        return Response(
            {
                "message": "Booking confirmed!",
                "booking": BookingSerializer(booking).data,
            },
            status=status.HTTP_201_CREATED,
        )


class BookingDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = BookingSerializer

    def get_queryset(self):
        if self.request.user.is_staff:
            return Booking.objects.select_related("flight")
        return Booking.objects.filter(user=self.request.user).select_related("flight")


class BookingCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            booking = get_object_or_404(
                Booking.objects.select_related("flight"),
                pk=pk,
                user=request.user,
            )
            if booking.booking_status == Booking.BookingStatus.CANCELLED:
                return Response(
                    {"error": "Booking is already cancelled."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            booking.booking_status = Booking.BookingStatus.CANCELLED
            booking.payment_status = Booking.PaymentStatus.REFUNDED
            booking.save(update_fields=["booking_status", "payment_status"])

            flight = Flight.objects.select_for_update().get(pk=booking.flight_id)
            flight.available_seats = min(flight.total_seats, flight.available_seats + booking.seats)
            flight.save(update_fields=["available_seats"])

        return Response(
            {
                "message": "Booking cancelled and seats restored.",
                "booking": BookingSerializer(booking).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        total_revenue = (
            Booking.objects.filter(
                payment_status=Booking.PaymentStatus.PAID,
                booking_status=Booking.BookingStatus.CONFIRMED,
            ).aggregate(total=Sum("total_price"))["total"]
            or 0
        )
        return Response(
            {
                "total_users": User.objects.count(),
                "pending_users": User.objects.filter(approval_status="pending").count(),
                "total_flights": Flight.objects.count(),
                "total_bookings": Booking.objects.count(),
                "confirmed_bookings": Booking.objects.filter(
                    booking_status=Booking.BookingStatus.CONFIRMED
                ).count(),
                "total_revenue": float(total_revenue),
            }
        )