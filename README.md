# HealthResilience AI

### AI-Powered Healthcare Capacity, Performance and Resilience Analytics

HealthResilience AI is a data-driven healthcare intelligence platform designed to help healthcare providers, policymakers, and decision-makers understand healthcare system capacity, evaluate performance, identify operational pressure, and assess resilience during and after major public health emergencies.

The platform combines healthcare performance analytics, workforce intelligence, interactive data visualizations, machine learning, resource monitoring, medical inventory management, and predictive analytics to support evidence-based healthcare planning and resource allocation.

**Live Application:** https://health-resilience-ai-one.vercel.app/

**Backend API:** https://healthresilienceai.onrender.com

**Source Code:** https://github.com/1ECA1/HealthResilienceAI

---

## 1. Problem Statement

Healthcare systems must expand capacity to serve growing populations, yet the COVID-19 pandemic exposed major weaknesses in healthcare delivery and resilience.

Hospitals and regional healthcare systems experienced overstretched intensive care units, missed emergency department targets, increased waiting lists, workforce shortages, and pressure on available healthcare resources.

Expanding healthcare capacity also increases demand for medical supplies, pharmaceuticals, electricity, water, and other essential resources. Poor resource management can contribute to unnecessary procurement, expired medicines, avoidable waste, and increased environmental impact.

Healthcare decision-makers therefore need better ways to understand system performance, identify capacity constraints, evaluate recovery after major disruptions, monitor essential resources, and make more efficient use of available supplies.

HealthResilience AI addresses these challenges through healthcare data analytics, comparative performance assessment, predictive modelling, and healthcare resource intelligence.

## 2. Project Objectives

The main objectives are to:

1. Analyse healthcare system performance across multiple countries and regions.
2. Identify healthcare systems experiencing capacity strain.
3. Evaluate how healthcare systems absorbed the COVID-19 pandemic shock.
4. Assess recovery and post-pandemic performance.
5. Examine relationships between healthcare spending, workforce availability, waiting times, and patient-care performance.
6. Apply machine learning to predict future ICU occupancy.
7. Monitor healthcare resource consumption and waste.
8. Support medical inventory management and medicine stockout risk assessment.
9. Provide interactive visualizations that support healthcare planning and decision-making.
10. Support more efficient healthcare resource allocation and resilient healthcare delivery.

## 3. Key Application Features

### 3.1 Healthcare Performance Dashboard

The dashboard provides an overview of healthcare system performance using key indicators.

Current dashboard indicators include:

- Total countries represented.
- Total healthcare systems.
- Average ICU occupancy.
- Average emergency department four-hour performance.
- Average elective waiting time.
- Average length of hospital stay.
- Average hospital beds per 1,000 population.
- Average doctors and nurses per 1,000 population.
- Workforce vacancy rate.
- Workforce burnout indicators.

The dashboard provides an overview of the healthcare dataset and helps users identify broad performance patterns.

### 3.2 Healthcare Capacity Analytics

The capacity analytics module examines important healthcare capacity indicators, including:

- ICU occupancy percentage.
- Emergency department four-hour performance.
- Hospital beds per 1,000 population.
- Elective waiting times.
- Average length of hospital stay.

Users can examine overall capacity indicators and quarterly trends.

### 3.3 AI-Powered ICU Occupancy Prediction

HealthResilience AI integrates a Random Forest machine learning model to estimate future ICU occupancy.

The model uses historical healthcare performance information to identify patterns associated with ICU occupancy.

The prediction module provides:

- Current ICU occupancy.
- Predicted next-quarter ICU occupancy.
- Predicted change in occupancy.
- Model performance information.
- Health system-specific prediction results.

**Model evaluation results:**

| Evaluation metric | Result |
|---|---:|
| Training records | 4,240 |
| Testing records | 1,272 |
| Total modelling records | 5,512 |
| Mean Absolute Error (MAE) | 3.0477 |
| Root Mean Squared Error (RMSE) | 3.839 |
| R-squared (R²) | 0.698 |
| Persistence baseline R² | 0.6217 |

The model achieved an R² of approximately 0.698 on its test data, compared with 0.6217 for the persistence baseline.

These results indicate that the model performed better than the baseline on the evaluation dataset.

Model predictions are estimates, not guaranteed future outcomes. The underlying hackathon dataset is synthetic.

### 3.4 Workforce Analytics

The workforce module examines healthcare staffing conditions and workforce pressure.

Available indicators include:

- Doctors per 1,000 population.
- Nurses per 1,000 population.
- Workforce vacancy rate.
- Burnout index.
- International recruitment percentage.

These indicators help users examine workforce availability and potential staffing pressures across healthcare systems.

### 3.5 Pandemic Recovery Analytics

The recovery analytics module compares average healthcare performance across the pandemic phases.

The application uses four phases defined in the supplied dataset:

| Pandemic phase | Period | Quarters |
|---|---|---:|
| Pre-Pandemic | 2018 Q1–2020 Q1 | 9 |
| Acute Pandemic | 2020 Q2–2021 Q3 | 6 |
| Recovery | 2021 Q4–2022 Q4 | 5 |
| Post-Pandemic | 2023 Q1–2024 Q4 | 8 |

The analytics endpoint provides phase-level averages for ICU occupancy, emergency department performance, elective waiting times, and length of stay.

The system also includes a system-level Pandemic Shock and Recovery Analysis that supports examination of individual healthcare systems against their pre-pandemic performance.

This analysis provides indicators and comparisons that help users understand changes in healthcare performance across different pandemic phases.

### 3.6 Healthcare System Comparison

The comparison module supports comparative analysis of healthcare systems.

Users can compare selected systems, examining:

- ICU occupancy.
- Emergency department performance.
- Elective waiting times.
- Length of hospital stay.
- Hospital beds.
- Doctors and nurses.
- Vacancy rates.
- Burnout indicators.
- International recruitment.

The module supports identification of differences in healthcare capacity and workforce conditions.

### 3.7 Policy Simulation Centre

The Policy Simulation Centre provides an interactive environment for exploring healthcare planning scenarios.

Users can select a healthcare system and adjust policy-related parameters to examine possible changes in healthcare performance and resource requirements.

The module is designed to support scenario-based planning and demonstrate how changes in healthcare conditions may influence system performance.

Simulation outputs should be interpreted as scenario estimates rather than guaranteed real-world outcomes.

### 3.8 AI Insights and Recommendations

The AI Insights Centre presents analytical findings derived from healthcare performance indicators.

It helps identify potential areas of concern, including:

- Long elective waiting times.
- Poor emergency department performance.
- High average length of stay.
- Healthcare capacity pressure.
- Workforce-related challenges.

The module presents identified issues alongside recommendations to support healthcare planning and decision-making.

### 3.9 Reports Centre

The Reports Centre provides access to healthcare analytical reports.

Available report categories include:

- Executive reports.
- Capacity reports.
- Workforce reports.
- AI insights reports.
- Pandemic recovery reports.

These reports help users review and communicate healthcare performance findings.

### 3.10 Sustainability and Waste Intelligence

The Sustainability and Waste Intelligence module extends HealthResilience AI beyond conventional healthcare performance analytics by introducing healthcare resource monitoring, waste management, medical inventory management, and medicine stockout prediction.

The module supports monitoring of essential healthcare resources and provides information that can help healthcare managers identify resource pressure and improve operational efficiency.

**Resource Usage Monitoring**

The resource monitoring functionality supports recording and analysing healthcare resource consumption, including:

- Electricity consumption.
- Water consumption.
- Fuel consumption.
- Other healthcare resource usage indicators.

Users can review resource records and consumption trends.

**Waste Management**

The waste management functionality supports recording and monitoring healthcare waste information.

It provides a way to organize waste-related records and examine waste generation across healthcare systems.

**Medical Inventory Management**

The medical inventory functionality supports recording and managing medicine stock information.

Inventory records include information such as:

- Healthcare system.
- Medicine name.
- Product code.
- Reporting year and quarter.
- Opening stock.
- Quantity received.
- Quantity issued.
- Closing stock.
- Reorder level.
- Expired quantity.
- Data quality and supporting notes.

The inventory module helps users monitor available stock and identify medicines that may require replenishment.

**Monthly Medicine Consumption Management**

HealthResilience AI includes a separate monthly medicine consumption management feature.

Users can record monthly medicine usage and stock information for individual healthcare systems.

Monthly consumption records include:

- Healthcare system.
- Medicine name.
- Product code.
- Unit of measurement.
- Reporting year and month.
- Quantity used.
- Stock on hand.
- On-order quantity.
- Lead time in days.
- Safety stock quantity.
- Stockout days.
- Data quality.
- Source reference and notes.

The system supports creating, viewing, updating, and deleting monthly consumption records.

Separating monthly consumption records from quarterly inventory records allows the platform to capture more detailed medicine usage information.

**AI-Powered Medicine Stockout Forecasting**

The medicine stockout forecasting functionality uses historical monthly medicine consumption and available inventory information to estimate future stock requirements and potential stockout risks.

The forecasting engine provides:

- Medicine and healthcare system identification.
- Forecast reporting month.
- Available stock.
- On-order quantity.
- Average monthly consumption.
- Estimated forecast consumption.
- Estimated days until stockout.
- Lead time.
- Safety stock quantity.
- Recommended reorder quantity.
- Risk classification.
- Forecast availability status.

The forecasting engine uses monthly consumption information when available and can fall back to quarterly inventory stock information.

At least three distinct months of consumption history are required for a forecast to become available.

Medicines with insufficient historical consumption data are identified separately instead of being presented as reliable forecasts.

The module supports better visibility into medicine availability, replenishment needs, and potential stockout risks.

**Data Quality and Interpretation**

Resource and medicine records may be measured, estimated, or otherwise classified according to their data quality.

Predictions and recommendations should be interpreted according to the quality and completeness of the available records.

### 3.11 User Management

The application includes user management functionality for managing platform accounts and access roles.

The system supports administrative management of users and role-based access to healthcare information.

### 3.12 Data Update Centre

The Data Update Centre provides an interface for submitting healthcare data updates.

It supports the platform's data-management workflow and helps organize the submission of additional information for healthcare analysis.

## 4. Dataset Description

The project uses the synthetic healthcare datasets supplied for the hackathon.

The dataset contains five main CSV files:

| Dataset | Description |
|---|---|
| country.csv | Country information, WHO region, income group, healthcare model, and population |
| date.csv | Quarterly dates and pandemic phase classifications |
| health_system.csv | Healthcare system information, area type, population, and hospital count |
| fact_health_performance.csv | Healthcare capacity, clinical performance, mortality, and spending indicators |
| workforce.csv | Healthcare workforce availability, vacancy, burnout, and recruitment indicators |

### Dataset Coverage

| Dataset component | Records |
|---|---:|
| Countries | 32 |
| Quarterly date records | 28 |
| Healthcare systems | 212 |
| Healthcare performance records | 5,936 |
| Workforce records | 1,484 |
| **Total records** | **7,692** |

### Important Dataset Indicators

**Healthcare performance:**

- Beds per 1,000 population.
- ICU occupancy percentage.
- Emergency department four-hour performance.
- Elective waiting time.
- Excess mortality per 100,000.
- Mortality per 1,000.
- Thirty-day readmission rate.
- Average length of stay.
- Healthcare spending per capita.

**Workforce:**

- Doctors per 1,000 population.
- Nurses per 1,000 population.
- Vacancy rate.
- Burnout index.
- International recruitment percentage.

**Country and healthcare system information:**

- Country name and ISO code.
- WHO region.
- Income group.
- Healthcare model.
- Population.
- Healthcare system area type.
- Hospital count.

### Additional Sustainability Records

The application also supports operational records for resource usage, waste management, quarterly medicine inventory, and monthly medicine consumption.

These records are managed separately from the original hackathon CSV datasets.

They allow the application to demonstrate additional healthcare resource-management and medicine forecasting capabilities.

### Data Limitations

The supplied hackathon datasets are synthetic and should not be interpreted as verified real-world hospital or patient records.

Analysis and predictions are based on the available dataset fields and separately submitted operational records.

Results should be interpreted as analytical demonstrations rather than clinical recommendations or verified national healthcare statistics.

## 5. Technology Stack

### Frontend

- React
- Vite
- JavaScript
- Tailwind CSS
- Recharts
- Lucide React
- Axios

### Backend

- Python
- Django
- Django REST Framework
- Gunicorn

### Database

- PostgreSQL

### Artificial Intelligence and Machine Learning

- Python
- Scikit-learn
- Random Forest Regression
- Pandas
- NumPy

### Deployment and Version Control

- Git
- GitHub
- Vercel
- Render

## 6. System Architecture

The application uses a frontend-backend architecture.

```text
                 USERS
                   |
                   v
          REACT FRONTEND
              (Vercel)
                   |
                   | REST API / Axios
                   |
                   v
          DJANGO REST API
               (Render)
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
    Analytics   Accounts   Predictions
       |           |           |
       +-----------+-----------+
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
   Sustainability  Reports   Data Management
       |           |           |
       +-----------+-----------+
                   |
                   v
             POSTGRESQL
              DATABASE
                   |
          +--------+--------+
          |                 |
          v                 v
   HEALTHCARE DATASETS   OPERATIONAL
                        SUSTAINABILITY
                           RECORDS
          |                 |
          +--------+--------+
                   |
                   v
           MACHINE LEARNING
           RANDOM FOREST MODEL
                   |
                   v
          PREDICTIVE ANALYTICS
```

### Application Workflow

1. Healthcare data is imported into the PostgreSQL database.
2. Django retrieves and processes the relevant healthcare records.
3. Analytics endpoints calculate performance and workforce indicators.
4. The machine learning model generates ICU occupancy predictions.
5. Operational sustainability and medicine records are submitted and stored.
6. Medicine consumption history and inventory information support stockout forecasting.
7. The React frontend retrieves information through REST API requests.
8. Users interact with dashboards, charts, comparisons, simulations, reports, and prediction tools.

## 7. Backend API Structure

The backend exposes REST API endpoints for authentication, dashboard data, healthcare systems, analytics, predictions, sustainability, and reports.

| Endpoint | Purpose |
|---|---|
| `/api/accounts/` | Account and authentication functionality |
| `/api/dashboard/overview/` | Dashboard summary statistics |
| `/api/countries/` | Country information |
| `/api/health-systems/` | Healthcare system records |
| `/api/analytics/capacity/` | Healthcare capacity analytics |
| `/api/analytics/recovery/` | Pandemic phase-level recovery analytics |
| `/api/analytics/comparison/` | Healthcare system comparison |
| `/api/analytics/insights/` | Analytical insights |
| `/api/predictions/icu/129/` | Example ICU occupancy prediction |
| `/api/reports/` | Reporting functionality |
| `/api/data-imports/` | Data import functionality |
| `/api/sustainability/` | Sustainability and resource-management functionality |
| `/api/sustainability/medicine-consumption/` | Monthly medicine consumption records |
| `/api/sustainability/medicine-stockouts/` | Medicine stockout forecasting |

The medicine stockout forecasting endpoint supports optional filters for healthcare system and forecast month.

Example:

```http
GET /api/sustainability/medicine-stockouts/?month=2026-12
```

Filter by healthcare system:

```http
GET /api/sustainability/medicine-stockouts/?system_id=129&month=2026-12
```

Authenticated endpoints require the appropriate access permissions.

## 8. User Access and Security

The application includes authentication and role-based access functionality.

Supported user roles include:

- Super Admin.
- Hospital Admin.
- Hospital Manager.
- Data Analyst.
- Government Viewer.

The system uses healthcare-system access restrictions to ensure that users only retrieve data within their authorized scope.

Sensitive configuration values, database credentials, and secret keys are managed through environment variables rather than committed to the source repository.

## 9. Installation and Local Development

### Prerequisites

Install the following:

- Python.
- Node.js and npm.
- PostgreSQL.
- Git.

### Clone the Repository

```bash
git clone https://github.com/1ECA1/HealthResilienceAI.git

cd HealthResilienceAI
```

### Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create the local environment configuration using the project's environment template and configure the database connection and Django settings.

Apply migrations:

```bash
python manage.py migrate
```

Import the healthcare datasets:

```bash
python manage.py import_health_data
```

Start the backend:

```bash
python manage.py runserver
```

Backend development address:

```text
http://127.0.0.1:8000/
```

### Frontend Setup

Open another terminal and navigate to the frontend:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment variable:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Start the frontend:

```bash
npm run dev
```

The Vite development server will display its local address in the terminal.

## 10. Production Deployment

The application is deployed using Vercel and Render.

| Component | Hosting platform |
|---|---|
| React frontend | Vercel |
| Django backend | Render |
| PostgreSQL database | Render |
| Source code | GitHub |

### Production URLs

**Frontend:**

https://health-resilience-ai-one.vercel.app/

**Backend:**

https://healthresilienceai.onrender.com

The frontend communicates with the deployed backend through the configured API base URL.

Production environment variables are configured through the respective hosting dashboards.

## 11. Expected Impact

HealthResilience AI aims to support:

- Better identification of healthcare capacity constraints.
- Improved understanding of pandemic-related healthcare disruption.
- Evidence-based evaluation of healthcare recovery.
- Better visibility into workforce pressures.
- Comparative assessment of healthcare system performance.
- More informed healthcare spending and resource allocation decisions.
- Improved visibility into healthcare resource consumption.
- Better monitoring of medical inventory and medicine availability.
- Early identification of potential medicine stockout risks.
- More efficient healthcare supply planning.
- Improved planning for future public health emergencies.

By combining analytics, machine learning, and operational resource intelligence, the platform demonstrates how healthcare data can be transformed into actionable information for decision-makers.

## 12. Future Development

Potential improvements include:

1. Advanced healthcare spending and efficiency analytics.
2. Automated healthcare capacity risk scoring.
3. More detailed workforce-performance relationship analysis.
4. Advanced resource allocation and capacity planning simulations.
5. More sophisticated medicine demand forecasting.
6. Improved procurement and replenishment recommendations.
7. Electricity and water efficiency analytics.
8. Clinical waste and environmental impact analysis.
9. Additional predictive models for healthcare capacity and performance.
10. Expanded interactive comparisons across countries and healthcare regions.
11. Advanced reporting and export functionality.

## 13. Project Team Contributions

The project supports collaboration across software development, data analytics, and healthcare insights.

The development work includes:

- Backend architecture and API development.
- Frontend application development.
- Database design and dataset integration.
- Machine learning model development and evaluation.
- Healthcare performance analytics.
- Data visualization and decision-support features.
- Sustainability and medical inventory functionality.
- Predictive medicine stockout analysis.
- Healthcare insights and recommendations.

Team contributions should be updated to reflect the actual responsibilities of each member.

## 14. Disclaimer

HealthResilience AI is an analytical and predictive decision-support prototype developed for a healthcare resilience hackathon.

The supplied hackathon datasets are synthetic. Additional operational records may be entered into the platform for demonstration and analysis.

Predictions and analytical findings are intended for demonstration, research, and educational purposes. They should not be used as a substitute for verified healthcare statistics, clinical judgement, or operational decisions without appropriate validation.

---

**HealthResilience AI — Building stronger, smarter, and more resilient healthcare systems through data and artificial intelligence.**