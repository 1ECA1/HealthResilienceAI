
from django.urls import path
from .views import predict_icu

urlpatterns = [
    path("icu/<int:system_id>/", predict_icu, name="predict-icu"),
]
