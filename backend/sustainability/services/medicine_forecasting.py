
from calendar import monthrange
from collections import defaultdict
from datetime import date
from decimal import Decimal


from sustainability.models import (
    MedicineConsumptionRecord,
    MedicineInventoryRecord,
)


ZERO = Decimal("0")


def next_month(reference_date):
    """Return the first day of the next calendar month."""
    if reference_date.month == 12:
        return date(reference_date.year + 1, 1, 1)

    return date(reference_date.year, reference_date.month + 1, 1)


def subtract_months(target_date, months):
    """Return a date shifted backwards by a number of months."""
    month_index = target_date.year * 12 + target_date.month - 1
    month_index -= months

    year = month_index // 12
    month = month_index % 12 + 1

    return date(year, month, 1)


def medicine_key(system_id, medicine_name, product_code):
    return (
        system_id,
        medicine_name.strip().casefold(),
        (product_code or "").strip().casefold(),
    )


def decimal_value(value):
    if value is None:
        return None

    return Decimal(str(value))


def forecast_medicine_stockouts(
    accessible_systems,
    forecast_month=None,
    history_months=6,
    minimum_history_months=3,
):
    """
    Forecast medicine stockout risks using monthly consumption
    and the latest available inventory snapshot.

    accessible_systems must be a queryset of health systems
    the requesting user is authorized to access.
    """

    if forecast_month is None:
        forecast_month = next_month(date.today())

    if forecast_month.day != 1:
        raise ValueError(
            "forecast_month must be the first day of a month."
        )

    if history_months < minimum_history_months:
        raise ValueError(
            "History window cannot be shorter than minimum history."
        )

    history_start = subtract_months(
        forecast_month,
        history_months,
    )

    inventory_records = MedicineInventoryRecord.objects.filter(
        system__in=accessible_systems
    ).select_related("system").order_by(
        "reporting_year",
        "reporting_quarter",
    )

    consumption_records = MedicineConsumptionRecord.objects.filter(
        system__in=accessible_systems
    ).select_related("system").order_by(
        "reporting_year",
        "reporting_month",
    )

    # ---------------------------------------------------------
    # 1. Group inventory records by medicine and health system.
    # ---------------------------------------------------------

    inventory_groups = defaultdict(list)

    for record in inventory_records:
        key = medicine_key(
            record.system_id,
            record.medicine_name,
            record.product_code,
        )

        inventory_groups[key].append(record)

    latest_inventory = {}

    for key, records in inventory_groups.items():

        latest_period = max(
            (
                record.reporting_year,
                record.reporting_quarter,
            )
            for record in records
        )

        latest_records = [
            record
            for record in records
            if (
                record.reporting_year,
                record.reporting_quarter,
            ) == latest_period
        ]

        closing_stock = sum(
            (
                decimal_value(record.closing_quantity) or ZERO
                for record in latest_records
            ),
            ZERO,
        )

        reorder_levels = [
            decimal_value(record.reorder_level)
            for record in latest_records
            if record.reorder_level is not None
        ]

        latest_inventory[key] = {
            "records": latest_records,
            "closing_stock": closing_stock,
            "reorder_level": (
                max(reorder_levels)
                if reorder_levels
                else None
            ),
            "reporting_year": latest_period[0],
            "reporting_quarter": latest_period[1],
        }

    # ---------------------------------------------------------
    # 2. Group monthly consumption records.
    # ---------------------------------------------------------

    consumption_groups = defaultdict(list)

    for record in consumption_records:

        record_month = date(
            record.reporting_year,
            record.reporting_month,
            1,
        )

        if not (
            history_start <= record_month < forecast_month
        ):
            continue

        key = medicine_key(
            record.system_id,
            record.medicine_name,
            record.product_code,
        )

        consumption_groups[key].append(record)

    # ---------------------------------------------------------
    # 3. Calculate forecasts.
    # ---------------------------------------------------------

    results = []

    for key, inventory in latest_inventory.items():

        records = consumption_groups.get(key, [])

        monthly_usage = defaultdict(Decimal)

        for record in records:
            month_key = (
                record.reporting_year,
                record.reporting_month,
            )

            monthly_usage[month_key] += (
                decimal_value(record.quantity_used) or ZERO
            )

        observed_months = sorted(monthly_usage.keys())

        history_count = len(observed_months)

                # Determine the quality of the consumption history.
        quality_values = {
            record.data_quality
            for record in records
            if record.data_quality
        }

        if len(quality_values) > 1:
            data_quality = "mixed"
        elif quality_values:
            data_quality = next(iter(quality_values))
        else:
            data_quality = "unknown"

        latest_consumption = (
            max(
                records,
                key=lambda record: (
                    record.reporting_year,
                    record.reporting_month,
                ),
            )
            if records
            else None
        )

        # Prefer stock from the latest monthly consumption
        # record when it is available.
        if (
            latest_consumption is not None
            and latest_consumption.stock_on_hand is not None
        ):
            stock_on_hand = decimal_value(
                latest_consumption.stock_on_hand
            )
            stock_source = "monthly_consumption"
        else:
            stock_on_hand = inventory["closing_stock"]
            stock_source = "quarterly_inventory"

        on_order = (
            decimal_value(latest_consumption.on_order_quantity)
            if (
                latest_consumption is not None
                and latest_consumption.on_order_quantity is not None
            )
            else ZERO
        )

        available_stock = stock_on_hand + on_order

        lead_time = (
            latest_consumption.lead_time_days
            if latest_consumption
            else None
        )

        safety_stock = (
            decimal_value(
                latest_consumption.safety_stock_quantity
            )
            if (
                latest_consumption
                and latest_consumption.safety_stock_quantity
                is not None
            )
            else None
        )

        result = {
            "system_id": key[0],
            "system_name": inventory["records"][0].system.system_name,
            "medicine_name": inventory["records"][0].medicine_name,
            "product_code": inventory["records"][0].product_code,
            "forecast_month": forecast_month.strftime("%Y-%m"),
            "inventory_year": inventory["reporting_year"],
            "inventory_quarter": inventory["reporting_quarter"],
            "stock_on_hand": float(stock_on_hand),
            "on_order_quantity": float(on_order),
            "available_stock": float(available_stock),
            "stock_source": stock_source,
            "reorder_level": (
                float(inventory["reorder_level"])
                if inventory["reorder_level"] is not None
                else None
            ),
            "history_months_available": history_count,
            "data_quality": data_quality,
            "average_monthly_consumption": None,
            "forecast_consumption": None,
            "estimated_days_until_stockout": None,
            "lead_time_days": lead_time,
            "safety_stock_quantity": (
                float(safety_stock)
                if safety_stock is not None
                else None
            ),
            "recommended_reorder_quantity": None,
            "risk_level": "insufficient_data",
            "forecast_status": "insufficient_history",
        }

        # Require enough actual monthly records.
        if history_count < minimum_history_months:
            result["forecast_message"] = (
                f"At least {minimum_history_months} distinct "
                "months of consumption history are required."
            )

            results.append(result)
            continue

        # -----------------------------------------------------
        # Calculate average daily consumption.
        # -----------------------------------------------------

        total_consumption = sum(
            monthly_usage.values(),
            ZERO,
        )

        observed_days = sum(
            monthrange(year, month)[1]
            for year, month in observed_months
        )

        if observed_days <= 0:
            results.append(result)
            continue

        average_daily_usage = (
            total_consumption / Decimal(observed_days)
        )

        average_monthly_usage = (
            total_consumption / Decimal(history_count)
        )

        forecast_days = monthrange(
            forecast_month.year,
            forecast_month.month,
        )[1]

        forecast_consumption = (
            average_daily_usage * Decimal(forecast_days)
        )

        result["average_monthly_consumption"] = round(
            float(average_monthly_usage),
            2,
        )

        result["forecast_consumption"] = round(
            float(forecast_consumption),
            2,
        )

        result["forecast_status"] = "forecast_available"

        # -----------------------------------------------------
        # Estimate days until stockout.
        # -----------------------------------------------------

        if average_daily_usage > ZERO:

            days_until_stockout = (
                available_stock / average_daily_usage
            )

            result["estimated_days_until_stockout"] = round(
                float(days_until_stockout),
                1,
            )

            if days_until_stockout <= Decimal(forecast_days):
                result["risk_level"] = "high"

            elif days_until_stockout <= Decimal(forecast_days * 2):
                result["risk_level"] = "medium"

            else:
                result["risk_level"] = "low"

        else:
            result["risk_level"] = "low"

        # -----------------------------------------------------
        # Calculate reorder quantity when inputs are available.
        # -----------------------------------------------------

        if lead_time is not None and safety_stock is not None:

            lead_time_demand = (
                average_daily_usage * Decimal(lead_time)
            )

            reorder_quantity = max(
                ZERO,
                lead_time_demand
                + safety_stock
                - available_stock,
            )

            result["recommended_reorder_quantity"] = round(
                float(reorder_quantity),
                2,
            )

        else:
            result["reorder_message"] = (
                "Lead time and safety stock are required "
                "for a reorder recommendation."
            )

        results.append(result)

    return results
