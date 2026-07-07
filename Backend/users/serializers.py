
from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    # Added so the view can return it to the frontend without extra boilerplate
    username = serializers.CharField(read_only=True)

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        ret.pop('password', None)
        return ret


class RegisterSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'username', 'password']
        extra_kwargs = {
            'password': {'write_only': True},
            'username': {'required': False, 'allow_blank': True} 
        }

    def validate(self, attrs):
        username = attrs.get('username', '').strip()
        email = attrs.get('email')

        # Scenario 1: Username was left blank despite frontend validation
        if not username and email:
            base_username = email.split('@')[0]
            username = base_username
            counter = 1
            while User.objects.filter(username=username).exists():
                username = f"{base_username}{counter}"
                counter += 1
            attrs['username'] = username

        # Scenario 2: User provided a custom username, check if it's taken
        elif User.objects.filter(username=username).exists():
            raise serializers.ValidationError({
                "username": "This username is already taken. Please try another one."
            })

        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)