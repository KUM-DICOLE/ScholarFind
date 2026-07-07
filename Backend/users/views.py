   

# # Create your views here.
from django.shortcuts import render
from rest_framework import viewsets, permissions
from .serializers import LoginSerializer, RegisterSerializer  
from .models import *
from rest_framework.response import Response
from django.contrib.auth import get_user_model, authenticate
from knox.models import AuthToken
from rest_framework import status
from knox.views import LoginView as KnoxLoginView
from knox.views import LogoutView as KnoxLogoutView
from rest_framework import permissions


User = get_user_model()
class LoginView(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    def create(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            email    = serializer.validated_data['email']
            password = serializer.validated_data['password']
            user     = authenticate(request, email=email, password=password)
            if user is not None:
                _, token = AuthToken.objects.create(user)
                return Response({
                    'token':    token,
                    'username': user.username or user.email.split("@")[0],
                    'email':    user.email,
                })
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RegisterView(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            _, token = AuthToken.objects.create(user) # Knox auto-login
            return Response({
                'token':    token,
                'username': user.username,
                'email':    user.email,
            }, status=status.HTTP_201_CREATED)
        
        # 💡 DEBUG: This print will output the exact reason for the 400 error in your terminal terminal!
        print("❌ VALIDATION ERRORS:", serializer.errors)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LogoutView(KnoxLogoutView):
    permission_classes = [permissions.IsAuthenticated]
