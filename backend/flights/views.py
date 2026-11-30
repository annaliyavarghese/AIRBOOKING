from django.shortcuts import render

# Create your views here.
import os
import requests
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Flight
from .serializers import FlightSerializer, FlightStatusUpdateSerializer


class FlightSearchView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = FlightSerializer

    def get_queryset(self):
        queryset = Flight.objects.all()
        params = self.request.query_params

        airport = params.get("airport")
        origin = params.get("origin")
        destination = params.get("destination")
        date = params.get("date")
        available = params.get("available")
        min_seats = params.get("min_seats")
        flight_status = params.get("status")

        if airport:
            queryset = queryset.filter(
                Q(origin__icontains=airport) | Q(destination__icontains=airport)
            )
        if origin:
            queryset = queryset.filter(origin__icontains=origin)
        if destination:
            queryset = queryset.filter(destination__icontains=destination)
        if date:
            queryset = queryset.filter(departure_time__date=date)
        if available and available.lower() == "true":
            queryset = queryset.filter(available_seats__gt=0)
        if min_seats and min_seats.isdigit():
            queryset = queryset.filter(available_seats__gte=int(min_seats))
        if flight_status:
            queryset = queryset.filter(status=flight_status)

        return queryset


class FlightDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = FlightSerializer
    queryset = Flight.objects.all()


class FlightLiveStatusView(APIView):
    """
    AirLabs API key ഉണ്ടെങ്കിൽ AirLabs വഴി live status എടുക്കും;
    അല്ലെങ്കിൽ OpenSky Network / Local DB status fallback നൽകും.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        flight = get_object_or_404(Flight, pk=pk)
        airlabs_key = os.getenv("AIRLABS_API_KEY")

        if airlabs_key:
            try:
                resp = requests.get(
                    "https://airlabs.co/api/v9/flight",
                    params={"flight_iata": flight.flight_number, "api_key": airlabs_key},
                    timeout=5,
                )
                if resp.ok:
                    payload = resp.json().get("response")
                    if payload:
                        return Response(
                            {
                                "source": "AirLabs",
                                "flight_number": flight.flight_number,
                                "live_status": payload.get("status", flight.get_status_display()),
                                "altitude": payload.get("alt"),
                                "speed": payload.get("speed"),
                                "lat": payload.get("lat"),
                                "lng": payload.get("lng"),
                                "db_status": flight.status,
                            }
                        )
            except requests.RequestException:
                pass

        # OpenSky Network public live aircraft check (callsign match)
        try:
            resp = requests.get(
                "https://opensky-network.org/api/states/all",
                params={"lamin": 8, "lomin": 68, "lamax": 37, "lomax": 97},
                timeout=4,
            )
            if resp.ok:
                states = resp.json().get("states") or []
                for state in states:
                    callsign = (state[1] or "").strip().upper()
                    if callsign == flight.flight_number.upper():
                        return Response(
                            {
                                "source": "OpenSky Network",
                                "flight_number": flight.flight_number,
                                "live_status": "In Air" if not state[8] else "On Ground",
                                "altitude": state[7],
                                "speed": state[9],
                                "lat": state[6],
                                "lng": state[5],
                                "db_status": flight.status,
                            }
                        )
        except requests.RequestException:
            pass

        return Response(
            {
                "source": "AirBooking Live Tracker",
                "flight_number": flight.flight_number,
                "live_status": flight.get_status_display(),
                "origin": flight.origin,
                "destination": flight.destination,
                "db_status": flight.status,
            }
        )


class AdminFlightListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = FlightSerializer
    queryset = Flight.objects.all()


class AdminFlightDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = FlightSerializer
    queryset = Flight.objects.all()


class AdminFlightStatusUpdateView(APIView):
    permission_classes = [IsAdminUser]

    def put(self, request, pk):
        flight = get_object_or_404(Flight, pk=pk)
        serializer = FlightStatusUpdateSerializer(flight, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {
                "message": f"Flight {flight.flight_number} status updated to {flight.get_status_display()}.",
                "flight": FlightSerializer(flight).data,
            },
            status=status.HTTP_200_OK,
        )