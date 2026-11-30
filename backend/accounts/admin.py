from django.contrib import admin

# Register your models here.
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ("username", "email", "approval_status", "is_staff", "is_active")
    list_filter = ("approval_status", "is_staff", "is_active")
    fieldsets = UserAdmin.fieldsets + (
        ("Approval Info", {"fields": ("approval_status", "phone")}),
    )