# HealthResilience AI
### AI-Powered Healthcare Capacity, Performance and Resilience Analytics

HealthResilience AI is a data-driven healthcare intelligence platform designed to help healthcare providers, policymakers, and decision-makers understand healthcare system capacity, evaluate performance, identify operational pressure, and assess resilience during and after major public health emergencies.

The platform combines healthcare performance analytics, workforce indicators, interactive data visualizations, and machine learning to support evidence-based healthcare planning and resource allocation.

Username: Alexone
Password: Alexone@#$

**Live Application:** https://health-resilience-ai-one.vercel.app/

**Backend API:** https://healthresilienceai.onrender.com

**Source Code:** https://github.com/1ECA1/HealthResilienceAI

---

## 1. Problem Statement

Healthcare systems must expand capacity to serve growing populations, yet the COVID-19 pandemic exposed major weaknesses in healthcare delivery and resilience.

Hospitals and regional healthcare systems experienced overstretched intensive care units, missed emergency department targets, increased waiting lists, workforce shortages, and pressure on available healthcare resources.

Expanding healthcare capacity also increases demand for medical supplies, pharmaceuticals, electricity, water, and other essential resources. Poor resource management can contribute to unnecessary procurement, expired medicines, avoidable waste, and increased environmental impact.

Healthcare decision-makers therefore need better ways to understand system performance, identify capacity constraints, evaluate recovery after major disruptions, and make more efficient use of available resources.

HealthResilience AI addresses these challenges through healthcare data analytics, comparative performance assessment, and predictive modelling.

## 2. Project Objectives

The main objectives are to:

1. Analyse healthcare system performance across multiple countries and regions.
2. Identify healthcare systems experiencing capacity strain.
3. Evaluate how healthcare systems absorbed the COVID-19 pandemic shock.
4. Assess recovery and post-pandemic performance.
5. Examine relationships between healthcare spending, workforce availability, waiting times, and patient-care performance.
6. Apply machine learning to predict future ICU occupancy.
7. Provide interactive visualizations that support healthcare planning and decision-making.
8. Support more efficient healthcare resource allocation and resilient healthcare delivery.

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

The existing recovery analytics module compares average healthcare performance across the pandemic phases.

The application uses four phases defined in the supplied dataset:

| Pandemic phase | Period | Quarters |
|---|---|---:|
| Pre-Pandemic | 2018 Q1–2020 Q1 | 9 |
| Acute Pandemic | 2020 Q2–2021 Q3 | 6 |
| Recovery | 2021 Q4–2022 Q4 | 5 |
| Post-Pandemic | 2023 Q1–2024 Q4 | 8 |

The existing analytics endpoint provides phase-level averages for ICU occupancy, emergency department performance, elective waiting times, and length of stay.

**Planned enhancement:** A system-level Pandemic Shock and Recovery Analysis will compare each healthcare system against its own pre-pandemic baseline, measure pandemic-period changes, and assess post-pandemic performance.

### 3.6 Healthcare System Comparison

The comparison module supports comparative analysis of healthcare systems.

Users can compare up to five selected systems, examining:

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

### 3.7 Recovery and Resource Efficiency Enhancements

Further analytical enhancements are planned to strengthen the platform's contribution to the hackathon challenge.

These include:

- Pandemic shock and recovery classification.
- Healthcare spending versus performance analysis.
- Capacity strain identification.
- Relationships between workforce pressure and healthcare outcomes.
- Comparative resource-efficiency analysis.
- Scenario-based healthcare resource allocation.

### 3.8 Medical Supply and Environmental Sustainability

The hackathon challenge also highlights medical supply availability, unnecessary procurement, resource wastage, and environmental impact.

The current dataset does not contain direct measurements of inventory, expired medicines, procurement, electricity, water, clinical waste, or carbon emissions.

These areas are therefore identified as future extensions rather than existing measured capabilities.

Potential extensions include:

- Medical inventory monitoring.
- Expiry and stockout risk analysis.
- Procurement planning.
- Resource allocation simulations.
- Electricity and water consumption monitoring.
- Clinical waste and environmental impact analysis.

Any simulation will be clearly distinguished from measured healthcare data.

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

### Dataset coverage

| Dataset component | Records |
|---|---:|
| Countries | 32 |
| Quarterly date records | 28 |
| Healthcare systems | 212 |
| Healthcare performance records | 5,936 |
| Workforce records | 1,484 |
| **Total records** | **7,692** |

### Important dataset indicators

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

### Data limitations

The supplied datasets are synthetic and should not be interpreted as verified real-world hospital or patient records.

Analysis and predictions are based on the available dataset fields. Results should be interpreted as analytical demonstrations rather than clinical recommendations or verified national healthcare statistics.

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
          +--------+--------+
          |        |        |
          v        v        v
       Analytics  Accounts  Predictions
          |        |        |
          +--------+--------+
                   |
                   v
             POSTGRESQL
              DATABASE
                   |
                   v
          HEALTHCARE DATASETS
                   |
                   v
          MACHINE LEARNING
          RANDOM FOREST MODEL
```

### Application workflow

1. Healthcare data is imported into the PostgreSQL database.
2. Django retrieves and processes the relevant healthcare records.
3. Analytics endpoints calculate performance and workforce indicators.
4. The machine learning model generates ICU occupancy predictions.
5. The React frontend retrieves information through REST API requests.
6. Users interact with dashboards, charts, comparisons, and prediction tools.

## 7. Backend API Structure

The backend exposes REST API endpoints for authentication, dashboard data, healthcare systems, analytics, predictions, and reports.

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

### Clone the repository

```bash
git clone https://github.com/1ECA1/HealthResilienceAI.git

cd HealthResilienceAI
```

### Backend setup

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

### Frontend setup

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

Frontend:

https://health-resilience-ai-one.vercel.app/

Backend:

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
- Improved planning for future public health emergencies.

By combining analytics and machine learning, the platform demonstrates how healthcare data can be transformed into actionable information for decision-makers.

## 12. Future Development

Planned improvements include:

1. Complete system-level pandemic shock and recovery analysis.
2. Advanced healthcare spending and efficiency analytics.
3. Automated healthcare capacity risk scoring.
4. More detailed workforce-performance relationship analysis.
5. Resource allocation and capacity planning simulations.
6. Medical inventory and procurement monitoring.
7. Environmental sustainability and healthcare waste analytics.
8. Additional predictive models for healthcare capacity and performance.
9. More advanced reporting and export functionality.
10. Expanded interactive comparisons across countries and healthcare regions.

## 13. Project Team Contributions

The project supports collaboration across software development, data analytics, and healthcare insights.

The development work includes:

- Backend architecture and API development.
- Frontend application development.
- Database design and dataset integration.
- Machine learning model development and evaluation.
- Healthcare performance analytics.
- Data visualization and decision-support features.

Team contributions should be updated to reflect the actual responsibilities of each member.

## 14. Disclaimer

HealthResilience AI is an analytical and predictive decision-support prototype developed for a healthcare resilience hackathon.

The supplied datasets are synthetic. Predictions and analytical findings are intended for demonstration, research, and educational purposes. They should not be used as a substitute for verified healthcare statistics, clinical judgement, or operational decisions without appropriate validation.

---

**HealthResilience AI — Building stronger, smarter, and more resilient healthcare systems through data and artificial intelligence.**