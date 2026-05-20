from fastapi import FastAPI
import joblib
import pandas as pd

app = FastAPI()

# load trained model
model = joblib.load("../models/symptom_model.pkl")
symptom_columns = joblib.load("../models/symptom_columns.pkl")


@app.post("/predict")
def predict(data: dict):

    user_symptoms = data["symptoms"]

    # build input vector
    input_data = pd.DataFrame(
        0,
        index=[0],
        columns=symptom_columns
    )

    for s in user_symptoms:
        if s in input_data.columns:
            input_data.at[0, s] = 1

    prediction = model.predict(input_data)[0]

    return {"disease": prediction}
