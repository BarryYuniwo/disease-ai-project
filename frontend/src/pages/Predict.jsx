import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import Navbar from "../components/Navbar";

export default function Predict() {
  const [input, setInput] = useState("");
  const [symptomsList, setSymptomsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [typedResults, setTypedResults] = useState([]);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const reportRef = useRef();
  const navigate = useNavigate();

  // =====================
  // FIX 1: Refs for interval index and interval ids.
  // Plain `let i = 0` inside setInterval creates a stale closure —
  // the callback always sees i=0, writes the same first item on every
  // tick, and leaves typedResults in a broken state → blank page.
  // Refs mutate in-place and are always current inside any closure.
  // =====================
  const typeIndexRef = useRef(0);
  const typeIntervalRef = useRef(null);
  const progressIntervalRef = useRef(null);

  const messages = [
    "Initializing AI engine...",
    "Analyzing symptom patterns...",
    "Matching with disease database...",
    "Evaluating probabilities...",
    "Finalizing diagnosis...",
  ];

  // =====================
  // FIX 3: Clean up ALL intervals on unmount.
  // Without this, navigating away mid-typing and coming back
  // starts a second interval writing to the same state as the
  // first — they fight each other and blank the page.
  // =====================
  useEffect(() => {
    return () => {
      if (typeIntervalRef.current) clearInterval(typeIntervalRef.current);
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, []);

  // =====================
  // LOADING PROGRESS SIMULATION
  // =====================
  const startProgress = () => {
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);

    let step = 0;
    setProgress(0);
    setMessage(messages[0]);

    progressIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 2;
        const threshold = step * 20;

        if (next >= threshold && step < messages.length) {
          setMessage(messages[step]);
          step++;
        }

        if (next >= 100) {
          clearInterval(progressIntervalRef.current);
          return 100;
        }

        return next;
      });
    }, 100);
  };

  // =====================
  // FIX 1: TYPING EFFECT — ref-based index, never stale
  // =====================
  const typeResults = (data) => {
    // Always clear any previous typing interval before starting fresh
    if (typeIntervalRef.current) clearInterval(typeIntervalRef.current);

    typeIndexRef.current = 0;
    setTypedResults([]);

    typeIntervalRef.current = setInterval(() => {
      const i = typeIndexRef.current;

      if (i >= data.length) {
        clearInterval(typeIntervalRef.current);
        return;
      }

      setTypedResults((prev) => [...prev, data[i]]);
      typeIndexRef.current += 1;
    }, 700);
  };

  // =====================
  // ANALYZE SYMPTOMS
  // FIX 2: The setTimeout now starts AFTER the API responds,
  // so res.data.predictions is guaranteed to exist when typeResults
  // fires. Previously, if the ML model took longer than 5s, the
  // timeout fired with undefined predictions → silent render crash
  // → blank page.
  // =====================
  const handleAnalyze = async () => {
    if (!input.trim()) {
      setError("Please enter at least one symptom.");
      return;
    }

    const symptoms = input
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (symptoms.length === 0) {
      setError("Please enter valid symptoms separated by commas.");
      return;
    }

    // Reset all result state before a new analysis
    setSymptomsList(symptoms);
    setLoading(true);
    setResults(null);
    setTypedResults([]);
    setError("");
    setSubmitted(false);

    startProgress();

    try {
      const token = localStorage.getItem("token");

      const res = await axios.post(
        "http://localhost:5000/api/predict",
        { symptoms },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const predictions = res.data.predictions;

      if (!predictions || predictions.length === 0) {
        setError("No predictions returned. Please try different symptoms.");
        setLoading(false);
        return;
      }

      // API has responded — now wait for the progress bar animation
      // to visually complete before showing results (UX only)
      setTimeout(() => {
        setResults(predictions);
        typeResults(predictions);
        setLoading(false);
      }, 5000);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Prediction failed. Please try again."
      );
      setLoading(false);
    }
  };

  // =====================
  // SUBMIT TO DOCTOR
  // =====================
  const handleSubmitToDoctor = async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "http://localhost:5000/api/patient/submit",
        { symptoms: symptomsList },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSubmitted(true);
    } catch (err) {
      alert("Failed to submit to doctor. Please try again.");
    }
  };

  // =====================
  // PDF EXPORT
  // FIX: explicit backgroundColor so html2canvas renders
  // Tailwind's bg-black + transparent overlays correctly.
  // Without this the export has invisible text on white background.
  // =====================
  const exportPDF = async () => {
    try {
      const canvas = await html2canvas(reportRef.current, {
        backgroundColor: "#000000",
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const img = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ unit: "px", format: "a4" });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const imgWidth = pageWidth - 20;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(img, "PNG", 10, 10, imgWidth, imgHeight);
      pdf.save("diagnosis-report.pdf");
    } catch (err) {
      alert("PDF export failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center">

      <Navbar />

      <div className="w-full max-w-2xl p-6">

        <h1 className="text-3xl font-bold mb-2 text-purple-400 tracking-widest text-center">
          AI DISEASE DETECTOR
        </h1>
        <p className="text-gray-500 text-sm text-center mb-8">
          Enter your symptoms and let the AI analyze possible conditions
        </p>

        {/* INPUT */}
        <div className="bg-white/10 p-6 rounded-xl backdrop-blur-lg border border-white/20">
          <textarea
            placeholder="Enter symptoms separated by commas (e.g. fever, headache, fatigue)..."
            className="w-full p-3 bg-transparent border border-white/20 rounded outline-none focus:border-purple-400 transition resize-none"
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.ctrlKey) handleAnalyze();
            }}
          />
          <p className="text-xs text-gray-600 mt-1 mb-3">Ctrl + Enter to analyze</p>

          <button
            onClick={handleAnalyze}
            disabled={loading}
            className={`w-full p-3 rounded-lg font-semibold transition ${
              loading
                ? "bg-gray-600 cursor-not-allowed"
                : "bg-purple-600 hover:bg-purple-700"
            }`}
          >
            {loading ? "Analyzing..." : "Analyze Symptoms"}
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mt-4 text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg p-3">
            {error}
          </div>
        )}

        {/* SYMPTOM TAGS */}
        {symptomsList.length > 0 && (
          <div className="mt-6">
            <p className="text-gray-400 text-sm mb-2">Analyzing symptoms:</p>
            <div className="flex flex-wrap gap-2">
              {symptomsList.map((s, i) => (
                <span
                  key={i}
                  className="bg-purple-800/60 border border-purple-500/30 px-3 py-1 rounded-full text-sm"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* LOADING PROGRESS */}
        {loading && (
          <div className="mt-10 text-center">
            <div className="text-purple-400 text-lg mb-4">{message}</div>

            <div className="w-full bg-gray-800 rounded-full h-3">
              <div
                className="bg-purple-500 h-3 rounded-full transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-2 text-sm text-gray-400">{progress}%</div>
          </div>
        )}

        {/* RESULTS */}
        {typedResults.length > 0 && (
          <div ref={reportRef} className="mt-10 space-y-4">

            <h2 className="text-green-400 text-xl">Diagnosis Complete</h2>

            {typedResults.map((item, i) => (
              <div
                key={i}
                className="bg-white/10 p-4 rounded-xl border border-white/20 animate-fadeIn"
              >
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-xl text-purple-300">{item.disease}</h3>
                  <span className="text-sm text-gray-400">
                    {item.confidence}% confidence
                  </span>
                </div>

                {/* Confidence bar */}
                <div className="w-full bg-gray-700 rounded-full h-1.5 mb-3">
                  <div
                    className="bg-purple-500 h-1.5 rounded-full"
                    style={{ width: `${item.confidence}%` }}
                  />
                </div>

                <p className="text-gray-300 text-sm">{item.description}</p>

                {item.precautions?.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {item.precautions.map((p, j) => (
                      <li key={j} className="text-green-300 text-sm flex gap-2">
                        <span>✓</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            {/* CHART — only renders once all results are typed */}
            {results && typedResults.length === results.length && (
              <div className="h-64 bg-white/5 p-3 rounded-xl border border-white/10">
                <ResponsiveContainer>
                  <BarChart data={results}>
                    <XAxis
                      dataKey="disease"
                      tick={{ fill: "#9ca3af", fontSize: 12 }}
                    />
                    <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "#111",
                        border: "1px solid #333",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                    />
                    <Bar dataKey="confidence" radius={[4, 4, 0, 0]}>
                      {results.map((_, index) => (
                        <Cell key={index} fill="#7c3aed" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* ACTIONS — only show once all results are typed */}
            {results && typedResults.length === results.length && (
              <div className="space-y-3 pb-6">
                {!submitted ? (
                  <button
                    onClick={handleSubmitToDoctor}
                    className="w-full bg-green-600 hover:bg-green-700 p-3 rounded-lg font-semibold transition"
                  >
                    Submit to Doctor for Review
                  </button>
                ) : (
                  <div className="text-green-400 text-center p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                    ✓ Case submitted —{" "}
                    <button
                      onClick={() => navigate("/dashboard")}
                      className="underline hover:text-green-300 transition font-semibold"
                    >
                      view in My Cases
                    </button>
                  </div>
                )}

                <button
                  onClick={exportPDF}
                  className="w-full bg-blue-600 hover:bg-blue-700 p-3 rounded-lg font-semibold transition"
                >
                  Export PDF Report
                </button>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}