from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AllUsersListView,
    ApproveRejectUserView,
    CurrentUserView,
    CustomLoginView,
    PendingUsersListView,
    RegisterView,
)

urlpatterns = [
    # Auth endpoints
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", CustomLoginView.as_view(), name="auth-login"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("auth/me/", CurrentUserView.as_view(), name="auth-me"),
    # Admin user management endpoints
    path("admin/users/", AllUsersListView.as_view(), name="admin-all-users"),
    path("admin/users/pending/", PendingUsersListView.as_view(), name="admin-pending-users"),
    path("admin/users/<int:pk>/approve/", ApproveRejectUserView.as_view(), name="admin-approve-user"),
]