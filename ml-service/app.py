from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import numpy as np
import pandas as pd

app = FastAPI()

# ==============================
# LOAD DATA
# ==============================

# Load datasets
desc_df = pd.read_csv("datasets/symptom_description.csv")
prec_df = pd.read_csv("datasets/symptom_precaution.csv")

# Normalize disease names in CSVs
desc_df["Disease"] = desc_df["Disease"].str.strip().str.lower()
prec_df["Disease"] = prec_df["Disease"].str.strip().str.lower()

# Load model and columns
model = joblib.load("model/symptom_model.pkl")
columns = list(joblib.load("model/symptom_columns.pkl"))

# ==============================
# NORMALIZATION FUNCTION
# ==============================

def normalize(text):
    return (
        text.strip()
        .lower()
        .replace("(", "")
        .replace(")", "")
        .replace("-", " ")
    )

# ==============================
# HELPERS
# ==============================

def get_description(disease):
    disease_norm = normalize(disease)

    desc_df["Disease_clean"] = desc_df["Disease"].apply(normalize)

    row = desc_df[desc_df["Disease_clean"] == disease_norm]

    if row.empty:
        row = desc_df[desc_df["Disease_clean"].str.contains(disease_norm, na=False)]

    if not row.empty:
        return row.iloc[0]["Description"]

    return "No description available"


def get_precautions(disease):
    disease_norm = normalize(disease)

    prec_df["Disease_clean"] = prec_df["Disease"].apply(normalize)

    row = prec_df[prec_df["Disease_clean"] == disease_norm]

    if row.empty:
        row = prec_df[prec_df["Disease_clean"].str.contains(disease_norm, na=False)]

    if not row.empty:
        return row.iloc[0][1:].dropna().tolist()

    return []

# ==============================
# ROUTES
# ==============================

@app.get("/")
def home():
    return {"message": "ML API is running"}


class SymptomInput(BaseModel):
    symptoms: list[str]


@app.post("/predict")
def predict(input_data: SymptomInput):
    try:
        # Create input vector
        input_vector = [0] * len(columns)

        for symptom in input_data.symptoms:
            symptom = symptom.strip().lower()

            if symptom in columns:
                index = columns.index(symptom)
                input_vector[index] = 1

        input_array = np.array([input_vector])

        # Get probabilities
        probs = model.predict_proba(input_array)[0]

        # Top 3 predictions
        top_indices = probs.argsort()[-3:][::-1]

        results = []

        for i in top_indices:
            disease = model.classes_[i]

            results.append({
                "disease": disease,
                "confidence": round(float(probs[i]) * 100, 2),
                "description": get_description(disease),
                "precautions": get_precautions(disease)
            })

        return {
            "predictions": results
        }

    except Exception as e:
        return {"error": str(e)}