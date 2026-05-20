import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function PatientDashboard() {
  const [cases, setCases] = useState([]);
  const notifiedRef = useRef({});

  const fetchCases = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get("http://localhost:5000/api/patient/cases", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = res.data.cases;

      // Notify only once per reviewed case using the ref
      data.forEach((c) => {
        if (c.status === "reviewed" && !notifiedRef.current[c._id]) {
          notifiedRef.current[c._id] = true;
          // Using a small timeout so React finishes rendering first
          setTimeout(() => alert("Doctor has reviewed your case!"), 100);
        }
      });

      setCases(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCases();
    const interval = setInterval(fetchCases, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-black text-white">

      <Navbar />

      <div className="p-6">
        <h1 className="text-3xl text-purple-400 mb-6 animate-fadeIn">
          My Cases
        </h1>

        {cases.length === 0 && (
          <p className="text-gray-500 text-center mt-20">
            No cases yet. Go to{" "}
            <Link to="/predict" className="text-purple-400 hover:underline">
              New Diagnosis
            </Link>{" "}
            to get started.
          </p>
        )}

        {cases.map((c) => (
          <div
            key={c._id}
            className="bg-white/10 p-4 rounded-xl mb-4 border border-white/20 hover:scale-[1.02] transition transform"
          >
            <p className="text-gray-300">
              <strong>Symptoms:</strong> {c.symptoms.join(", ")}
            </p>

            <p className="text-green-400 mt-1">
              <strong>AI Prediction:</strong> {c.mlPrediction}
            </p>

            {/* STATUS TIMELINE */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Submitted</span>
                <span>Under Review</span>
                <span>Reviewed</span>
              </div>

              <div className="flex gap-2">
                {/* Step 1: always green */}
                <div className="flex-1 h-2 bg-green-500 rounded"></div>

                {/* Step 2: yellow if under review or reviewed, gray if pending */}
                <div
                  className={`flex-1 h-2 rounded transition-colors duration-500 ${
                    c.status === "pending" ? "bg-gray-600" : "bg-yellow-500"
                  }`}
                />

                {/* Step 3: green only if reviewed */}
                <div
                  className={`flex-1 h-2 rounded transition-colors duration-500 ${
                    c.status === "reviewed" ? "bg-green-500" : "bg-gray-600"
                  }`}
                />
              </div>
            </div>

            {/* DOCTOR COMMENT */}
            {c.doctorComment && (
              <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg animate-fadeIn">
                <p className="text-blue-400 text-sm">
                  <strong>Doctor's note:</strong> {c.doctorComment}
                </p>
              </div>
            )}

            {/* STATUS BADGE */}
            <div className="mt-3">
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  c.status === "reviewed"
                    ? "bg-green-500/20 text-green-400"
                    : c.status === "pending"
                    ? "bg-yellow-500/20 text-yellow-400"
                    : "bg-gray-500/20 text-gray-400"
                }`}
              >
                {c.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}