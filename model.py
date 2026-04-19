import os
import inspect
import numpy as np
import pandas as pd
import joblib
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

try:
    from imblearn.over_sampling import SMOTE
except ImportError:
    SMOTE = None

DATASET_FILE = os.path.join(os.path.dirname(__file__), "dataset.csv")
MODEL_FILE = os.path.join(os.path.dirname(__file__), "fraud_model.joblib")

class FraudModel:
    def __init__(self, dataset_path=DATASET_FILE, model_path=MODEL_FILE):
        self.dataset_path = dataset_path
        self.model_path = model_path
        self.common_locations = [
            "Mumbai",
            "Delhi",
            "Bangalore",
            "Chennai",
            "Kolkata",
        ]
        self.payment_methods = ["UPI", "Card", "Net Banking"]
        self.pipeline = None
        self.best_model_name = None
        self.metrics = {}
        self.confusion_matrix = None
        self.feature_importances = []
        self._load_or_train()

    def _load_or_train(self):
        if os.path.exists(self.model_path):
            try:
                saved = joblib.load(self.model_path)
                self.pipeline = saved["pipeline"]
                self.best_model_name = saved["best_model_name"]
                self.metrics = saved["metrics"]
                self.confusion_matrix = saved["confusion_matrix"]
                self.feature_importances = saved["feature_importances"]
                print(f"[FraudModel] Loaded saved model: {self.best_model_name}")

                # Verify the loaded model is compatible with the current sklearn version
                try:
                    sample_row = pd.DataFrame([
                        {
                            "transaction_amount": 100.0,
                            "hour": 12,
                            "night_flag": 0,
                            "location_risk": 0,
                            "location": "Mumbai",
                            "payment_method": "UPI",
                        }
                    ])
                    self.pipeline.predict_proba(sample_row)
                    return
                except Exception as verify_error:
                    print(
                        f"[FraudModel] Saved model verification failed: {verify_error}. Retraining from dataset."
                    )
            except Exception as load_error:
                print(f"[FraudModel] Could not load saved model, retraining from dataset. Reason: {load_error}")
        self._train()

    def _load_dataset(self):
        if not os.path.exists(self.dataset_path):
            raise FileNotFoundError(f"Dataset not found: {self.dataset_path}")
        df = pd.read_csv(self.dataset_path)
        df = df.dropna(subset=["transaction_amount", "location", "time", "payment_method", "is_fraud"])
        df["hour"] = df["time"].apply(self._parse_time)
        df["night_flag"] = df["hour"].apply(lambda value: 1 if value < 6 or value >= 20 else 0)
        df["location_risk"] = df["location"].apply(lambda value: 0 if value in self.common_locations else 1)
        return df

    def _parse_time(self, time_str):
        try:
            hour = int(str(time_str).split(":")[0])
            return max(0, min(hour, 23))
        except Exception:
            return 12

    def _build_pipeline(self, model):
        numeric_features = ["transaction_amount", "hour", "night_flag", "location_risk"]
        categorical_features = ["location", "payment_method"]

        numeric_transformer = Pipeline([("scale", StandardScaler())])
        encoder_kwargs = {"handle_unknown": "ignore"}
        if "sparse_output" in inspect.signature(OneHotEncoder.__init__).parameters:
            encoder_kwargs["sparse_output"] = False
        else:
            encoder_kwargs["sparse"] = False

        categorical_transformer = Pipeline([
            ("onehot", OneHotEncoder(**encoder_kwargs))
        ])

        preprocessor = ColumnTransformer(
            [
                ("numeric", numeric_transformer, numeric_features),
                ("categorical", categorical_transformer, categorical_features),
            ],
            remainder="drop",
        )

        return Pipeline([("preprocessor", preprocessor), ("classifier", model)])

    def _prepare_training_data(self, df):
        feature_columns = ["transaction_amount", "hour", "night_flag", "location_risk", "location", "payment_method"]
        X = df[feature_columns]
        y = df["is_fraud"].astype(int)
        return X, y

    def _train(self):
        df = self._load_dataset()
        X, y = self._prepare_training_data(df)

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, stratify=y, random_state=42
        )

        if SMOTE is not None:
            smote = SMOTE(random_state=42)
            try:
                X_train_res, y_train_res = smote.fit_resample(X_train, y_train)
                print("[FraudModel] Applied SMOTE oversampling to balance the training set.")
            except Exception:
                X_train_res, y_train_res = X_train, y_train
                print("[FraudModel] SMOTE failed, continuing without oversampling.")
        else:
            X_train_res, y_train_res = X_train, y_train
            print("[FraudModel] imbalanced-learn not installed; using class weights instead.")

        candidate_models = [
            ("Logistic Regression", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
            ("Decision Tree", DecisionTreeClassifier(class_weight="balanced", random_state=42)),
            (
                "Random Forest",
                RandomForestClassifier(n_estimators=150, class_weight="balanced", random_state=42),
            ),
        ]

        best_score = -1.0
        for name, estimator in candidate_models:
            pipeline = self._build_pipeline(estimator)
            fold = StratifiedKFold(n_splits=4, shuffle=True, random_state=42)
            try:
                scores = cross_val_score(pipeline, X_train_res, y_train_res, cv=fold, scoring="f1")
            except Exception:
                scores = cross_val_score(pipeline, X_train_res, y_train_res, cv=3, scoring="f1")
            mean_score = float(np.mean(scores))
            print(f"[FraudModel] {name} cross-val F1: {mean_score:.3f}")
            if mean_score > best_score:
                best_score = mean_score
                self.best_model_name = name
                self.pipeline = pipeline

        self.pipeline.fit(X_train_res, y_train_res)
        y_pred = self.pipeline.predict(X_test)

        self.metrics = {
            "accuracy": float(round(accuracy_score(y_test, y_pred), 4)),
            "precision": float(round(precision_score(y_test, y_pred, zero_division=0), 4)),
            "recall": float(round(recall_score(y_test, y_pred, zero_division=0), 4)),
            "f1_score": float(round(f1_score(y_test, y_pred, zero_division=0), 4)),
        }
        self.confusion_matrix = confusion_matrix(y_test, y_pred).tolist()
        self.feature_importances = self._compute_feature_importances()

        joblib.dump(
            {
                "pipeline": self.pipeline,
                "best_model_name": self.best_model_name,
                "metrics": self.metrics,
                "confusion_matrix": self.confusion_matrix,
                "feature_importances": self.feature_importances,
            },
            self.model_path,
        )

        print(f"[FraudModel] Selected model: {self.best_model_name}")
        print(f"[FraudModel] Evaluation metrics: {self.metrics}")
        print(f"[FraudModel] Confusion matrix: {self.confusion_matrix}")

    def _compute_feature_importances(self):
        classifier = self.pipeline.named_steps["classifier"]
        preprocessor = self.pipeline.named_steps["preprocessor"]
        numeric_features = ["transaction_amount", "hour", "night_flag", "location_risk"]

        if hasattr(preprocessor.named_transformers_["categorical"].named_steps["onehot"], "get_feature_names_out"):
            categorical_features = preprocessor.named_transformers_["categorical"].named_steps[
                "onehot"
            ].get_feature_names_out(["location", "payment_method"])
        else:
            categorical_features = []

        feature_names = numeric_features + list(categorical_features)

        if hasattr(classifier, "feature_importances_"):
            importances = classifier.feature_importances_
        elif hasattr(classifier, "coef_"):
            importances = np.abs(classifier.coef_[0])
        else:
            importances = np.zeros(len(feature_names))

        importance_pairs = sorted(
            zip(feature_names, importances), key=lambda item: item[1], reverse=True
        )
        top_features = [
            {"feature": name, "importance": float(round(value, 4))}
            for name, value in importance_pairs[:5]
        ]
        return top_features

    def _create_explanation(self, amount, night_flag, location_risk, payment_method, probability, prediction):
        reasons = []
        if amount > 2200:
            reasons.append("High transaction amount significantly increased risk.")
        elif amount > 1500:
            reasons.append("Above-average amount added risk.")
        else:
            reasons.append("Transaction amount is within a normal range.")

        if night_flag:
            reasons.append("Late-night transaction time increased risk.")
        else:
            reasons.append("Transaction time is within normal business hours.")

        if location_risk:
            reasons.append("Location is unusual compared to common patterns.")
        else:
            reasons.append("Location is common for this system.")

        if payment_method == "Net Banking" and amount > 1800:
            reasons.append("Large net banking transactions are considered more sensitive.")

        if prediction == "Fraud":
            reasons.append("The model classified this transaction as high risk.")
        elif prediction == "Suspicious":
            reasons.append("The transaction may require additional review.")
        else:
            reasons.append("The model considers this transaction low risk.")

        return reasons

    def _compute_risk_score(self, probability, amount, night_flag, location_risk, payment_method):
        score = probability * 70
        score += night_flag * 8
        score += location_risk * 10
        if amount > 2000:
            score += 7
        if payment_method == "Net Banking" and amount > 1800:
            score += 5
        return int(min(round(score), 100))

    def predict(self, payload):
        amount = float(payload.get("transaction_amount", 0))
        location = str(payload.get("location", "Unknown")).strip()
        time_str = str(payload.get("time", "12:00")).strip()
        payment_method = str(payload.get("payment_method", "Card")).strip()

        hour = self._parse_time(time_str)
        night_flag = 1 if hour < 6 or hour >= 20 else 0
        location_risk = 0 if location in self.common_locations else 1

        row = pd.DataFrame(
            [
                {
                    "transaction_amount": amount,
                    "hour": hour,
                    "night_flag": night_flag,
                    "location_risk": location_risk,
                    "location": location,
                    "payment_method": payment_method,
                }
            ]
        )

        probability = float(self.pipeline.predict_proba(row)[0][1])
        risk_score = self._compute_risk_score(
            probability, amount, night_flag, location_risk, payment_method
        )

        if risk_score > 70:
            prediction = "Fraud"
        elif risk_score >= 40:
            prediction = "Suspicious"
        else:
            prediction = "Safe"

        explanation = self._create_explanation(
            amount,
            night_flag,
            location_risk,
            payment_method,
            probability,
            prediction,
        )

        # Return simplified result without model details
        simple_explanation = "Transaction seems normal" if prediction == "Safe" else "Unusual pattern detected"

        return {
            "prediction": prediction,
            "risk_score": risk_score,
            "confidence": round(probability * 100, 2),
            "explanation": simple_explanation,
        }

_model_instance = None


def load_model():
    global _model_instance
    if _model_instance is None:
        _model_instance = FraudModel()
    return _model_instance
