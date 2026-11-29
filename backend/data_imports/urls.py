
from django.urls import path
from . import views

urlpatterns = [
    path("preview/", views.preview_upload, name="preview-upload"),
    path("import/", views.confirm_import, name="confirm-import"),
]
