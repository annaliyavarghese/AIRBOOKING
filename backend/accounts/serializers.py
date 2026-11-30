from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "phone",
            "approval_status",
            "is_staff",
            "created_at",
        )
        read_only_fields = ("id", "approval_status", "is_staff", "created_at")


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
    )

    class Meta:
        model = User
        fields = ("username", "email", "password", "first_name", "last_name", "phone")

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
            phone=validated_data.get("phone", ""),
            approval_status=User.ApprovalStatus.PENDING,
        )
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)

        if self.user.approval_status == User.ApprovalStatus.PENDING:
            raise AuthenticationFailed("Your account is pending admin approval.")
        if self.user.approval_status == User.ApprovalStatus.REJECTED:
            raise AuthenticationFailed("Your account registration was rejected.")

        data["user"] = UserSerializer(self.user).data
        return data