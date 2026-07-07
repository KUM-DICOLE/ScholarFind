from django.contrib.auth import get_user_model
User = get_user_model()

class EmailAuthBackend:
    def authenticate(self, request, username=None, email=None, password=None, **kwargs):
        # Accept both 'username' and 'email' kwargs
        # Django admin passes credentials as 'username'
        login_email = email or username
        if not login_email:
            return None
        try:
            user = User.objects.get(email=login_email)
            if user.check_password(password):
                return user
        except User.DoesNotExist:
            return None

    def get_user(self, user_id):
        try:
            return User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return None