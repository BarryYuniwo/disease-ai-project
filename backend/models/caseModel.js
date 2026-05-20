import mongoose from "mongoose";

const caseSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    symptoms: {
      type: [String],
      required: true
    },
    mlPrediction: {
      type: String,
      default: ""
    },
    doctorComment: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["pending", "reviewed"],
      default: "pending"
    }
  },
  { timestamps: true }
);

export default mongoose.model("Case", caseSchema);