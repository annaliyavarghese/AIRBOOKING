from django.urls import path
from .views import (
    AdminFlightDetailView,
    AdminFlightListCreateView,
    AdminFlightStatusUpdateView,
    FlightDetailView,
    FlightLiveStatusView,
    FlightSearchView,
)

urlpatterns = [
    path("flights/search/", FlightSearchView.as_view(), name="flight-search"),
    path("flights/<int:pk>/", FlightDetailView.as_view(), name="flight-detail"),
    path("flights/<int:pk>/live-status/", FlightLiveStatusView.as_view(), name="flight-live-status"),
    path("admin/flights/", AdminFlightListCreateView.as_view(), name="admin-flights"),
    path("admin/flights/<int:pk>/", AdminFlightDetailView.as_view(), name="admin-flight-detail"),
    path("admin/flights/<int:pk>/status/", AdminFlightStatusUpdateView.as_view(), name="admin-flight-status"),
]