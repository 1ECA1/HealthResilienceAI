
from django.urls import path

from .views import (
    ResourceUsageListCreateView,
    ResourceUsageDetailView,
    WasteListCreateView,
    WasteDetailView,
    MedicineInventoryListCreateView,
    MedicineInventoryDetailView,
    MedicineConsumptionListCreateView,
    MedicineConsumptionDetailView,
    MedicineStockoutForecastView,
)

from .export_views import (
    sustainability_pdf_report,
    export_resources_csv,
    export_waste_csv,
    export_inventory_csv,
)


urlpatterns = [
    path(
        "exports/pdf/",
        sustainability_pdf_report,
        name="sustainability-pdf-export",
    ),
    path(
        "exports/resources.csv",
        export_resources_csv,
        name="sustainability-resources-csv",
    ),
    path(
        "exports/waste.csv",
        export_waste_csv,
        name="sustainability-waste-csv",
    ),
    path(
        "exports/inventory.csv",
        export_inventory_csv,
        name="sustainability-inventory-csv",
    ),
    path(
        "resources/",
        ResourceUsageListCreateView.as_view(),
        name="resource-usage-list",
    ),
    path(
        "resources/<int:pk>/",
        ResourceUsageDetailView.as_view(),
        name="resource-usage-detail",
    ),

    path(
        "waste/",
        WasteListCreateView.as_view(),
        name="waste-list",
    ),
    path(
        "waste/<int:pk>/",
        WasteDetailView.as_view(),
        name="waste-detail",
    ),

    path(
        "inventory/",
        MedicineInventoryListCreateView.as_view(),
        name="medicine-inventory-list",
    ),
    # Monthly medicine consumption
    path(
        "medicine-consumption/",
        MedicineConsumptionListCreateView.as_view(),
        name="medicine-consumption-list",
    ),
    path(
        "medicine-consumption/<int:pk>/",
        MedicineConsumptionDetailView.as_view(),
        name="medicine-consumption-detail",
    ),
    path(
        "predictions/medicine-stockouts/",
        MedicineStockoutForecastView.as_view(),
        name="medicine-stockout-forecast",
    ),
            path(
        "inventory/<int:pk>/",
        MedicineInventoryDetailView.as_view(),
        name="medicine-inventory-detail",
    ),
]
