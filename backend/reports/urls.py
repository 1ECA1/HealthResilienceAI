
from django.urls import path
from . import views

urlpatterns = [
    path("<str:report_type>/", views.download_report, name="download-report"),
]
