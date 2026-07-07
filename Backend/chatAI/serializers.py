from rest_framework import serializers


class ChatRequestSerializer(serializers.Serializer):
    message = serializers.CharField(required=True, max_length=2000)

class ChatRecommendationSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    title = serializers.CharField()
    amount = serializers.CharField()
    deadline = serializers.CharField(allow_null=True)
    type = serializers.CharField()
    match_score = serializers.IntegerField()
    host_country = serializers.CharField()
    field = serializers.CharField(allow_null=True)


class ChatResponseSerializer(serializers.Serializer):
    reply = serializers.CharField()
    recommendations = ChatRecommendationSerializer(many=True, required=False)
    profile = serializers.DictField(required=False)
    session = serializers.DictField(required=False)