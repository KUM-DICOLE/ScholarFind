from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager

class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is a required field')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)  # Add this

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)

class CustomUser(AbstractUser):  # Changed from customUser to CustomUser (PEP8)
    email = models.EmailField(max_length=254, unique=True)
    username = models.CharField(max_length=150, blank=True, null=True)
    
    # These fields are inherited from AbstractUser but make sure they exist
    # is_staff = models.BooleanField(default=False)  # Inherited
    # is_active = models.BooleanField(default=True)   # Inherited
    # is_superuser = models.BooleanField(default=False) # Inherited
    
    objects = CustomUserManager()
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []  # username is not required since it's optional

    def __str__(self):
        return self.email