import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'auth.settings')
django.setup()

from users.models import CustomUser
from django.contrib.auth import get_user_model

User = get_user_model()

def inspect_users():
    print("\n" + "="*60)
    print("USER INSPECTION REPORT")
    print("="*60)
    
    total = User.objects.count()
    print(f"\n📊 Total Users: {total}")
    print(f"📊 Superusers: {User.objects.filter(is_superuser=True).count()}")
    print(f"📊 Staff Users: {User.objects.filter(is_staff=True).count()}")
    print(f"📊 Active Users: {User.objects.filter(is_active=True).count()}")
    
    print("\n" + "-"*60)
    print("DETAILED USER LIST")
    print("-"*60)
    
    for i, user in enumerate(User.objects.all(), 1):
        print(f"\n{i}. {user.email}")
        print(f"   ├── ID: {user.id}")
        print(f"   ├── Username: {user.username}")
        print(f"   ├── Staff: {'✅' if user.is_staff else '❌'}")
        print(f"   ├── Superuser: {'✅' if user.is_superuser else '❌'}")
        print(f"   ├── Active: {'✅' if user.is_active else '❌'}")
        print(f"   ├── Last Login: {user.last_login}")
        print(f"   └── Date Joined: {user.date_joined}")
    
    print("\n" + "="*60)
    
    # Check for issues
    superusers = User.objects.filter(is_superuser=True)
    for user in superusers:
        if not user.is_staff:
            print(f"⚠️ WARNING: Superuser {user.email} has is_staff=False!")
        if not user.is_active:
            print(f"⚠️ WARNING: Superuser {user.email} has is_active=False!")

if __name__ == "__main__":
    inspect_users()