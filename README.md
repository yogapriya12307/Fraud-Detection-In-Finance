# Smart AI-Based Financial Fraud Detection System

A complete multi-page web application for academic projects, built with Flask, scikit-learn, and a clean, modern frontend. This project demonstrates transaction analysis, ML-based fraud detection, and structured data presentation suitable for second-year academic evaluation.

## 🎯 Features

- **Multi-page Navigation**: Clean separation of functionality across different pages
- **Dashboard**: Overview with transaction statistics and simple charts
- **Transaction Analysis**: Real-time fraud detection with risk scoring
- **Transaction History**: Searchable and filterable transaction log
- **Alerts**: High-risk transaction monitoring
- **Responsive Design**: Works on desktop and mobile devices

## 📁 Project Structure

- `app.py` — Flask backend with multiple routes and API endpoints
- `model.py` — Machine learning model training and prediction logic
- `templates/` — HTML templates for each page
  - `base.html` — Base template with navigation
  - `dashboard.html` — Overview page
  - `analyze.html` — Transaction analysis page
  - `history.html` — Transaction history page
  - `alerts.html` — High-risk alerts page
- `static/style.css` — Modern, clean styling with Poppins font
- `static/script.js` — Frontend JavaScript utilities
- `dataset.csv` — Sample transaction dataset for training
- `fraud_model.joblib` — Trained ML model
- `transactions.json` — Stored transaction history

## 🛠️ Requirements

- Python 3.8+
- Flask
- pandas
- numpy
- scikit-learn
- joblib

## 🚀 Installation & Setup

1. **Clone or download** the project files
2. **Create a virtual environment** (recommended):
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

## ▶️ Running the Application

```bash
python app.py
```

Then open `http://127.0.0.1:5000` in your browser.

## 🎨 Design Features

- **Light Mode Only**: Clean white/light grey background
- **Color Scheme**: Green (Safe), Red (Fraud), Blue (Primary actions)
- **Typography**: Poppins font for modern, readable text
- **UI Elements**: Soft shadows, rounded cards (8-10px radius)
- **Responsive**: Mobile-friendly design

## 🤖 ML Implementation

- **Model**: Ensemble of Logistic Regression, Decision Tree, and Random Forest
- **Features**: Transaction amount, location, time, payment method
- **Output**: Risk score (0-100), prediction (Safe/Fraud), confidence percentage
- **No Model Details**: Focus on user-friendly explanations only

## 📊 Pages Overview

### Dashboard
- Transaction summary statistics
- Simple pie chart showing safe vs fraud distribution
- System status indicator

### Analyze Transaction
- Clean form for transaction input
- Real-time analysis with risk score and progress bar
- Simple explanations ("Transaction seems normal" or "Unusual pattern detected")

### Transaction History
- Complete log of all analyzed transactions
- Search and filter functionality
- Color-coded status badges

### Alerts
- High-risk transaction notifications
- Immediate attention warnings
- Detailed transaction information

## 🔧 API Endpoints

- `GET /` — Dashboard
- `GET /analyze` — Transaction analysis page
- `GET /history` — Transaction history page
- `GET /alerts` — Alerts page
- `POST /predict` — Transaction fraud prediction API

## 📈 Academic Project Value

This multi-page structure makes the project:
- **Easier to present** during demonstrations
- **Better organized** for evaluation
- **More professional** in appearance
- **Clearer in functionality separation**
- **Suitable for academic grading criteria**

## 📝 License

This project is for educational purposes. Feel free to use and modify for academic projects.
