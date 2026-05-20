import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function DoctorDashboard() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState(null);
  const [comment, setComment] = useState("");
  const [updating, setUpdating] = useState(false);

  const navigate = useNavigate();

  // =====================
  // LOGOUT
  // =====================
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login", { replace: true });
  };

  // =====================
  // FETCH CASES
  // =====================
  const fetchCases = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get("http://localhost:5000/api/doctor/cases", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setCases(res.data.cases);
    } catch (err) {
      console.error(err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  // =====================
  // OPEN CASE (pre-fill existing comment)
  // =====================
  const handleOpenCase = (c) => {
    setSelectedCase(c);
    setComment(c.doctorComment || "");
  };

  // =====================
  // UPDATE CASE
  // =====================
  const handleUpdate = async (id) => {
    if (!comment.trim()) {
      alert("Please enter a comment before saving.");
      return;
    }

    try {
      setUpdating(true);

      const token = localStorage.getItem("token");

      await axios.put(
        `http://localhost:5000/api/doctor/cases/${id}`,
        { doctorComment: comment },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setComment("");
      setSelectedCase(null);
      fetchCases();
    } catch (err) {
      console.error(err.response?.data || err.message);
      alert("Update failed. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">

      {/* NAVBAR */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <h1 className="text-xl text-purple-400 font-semibold">MedAI — Doctor Portal</h1>
        <button
          onClick={handleLogout}
          className="text-sm bg-red-600/20 hover:bg-red-600/40 text-red-400 px-3 py-1 rounded transition"
        >
          Logout
        </button>
      </div>

      <div className="p-6">
        <h1 className="text-3xl text-purple-400 mb-2">Patient Cases</h1>
        <p className="text-gray-500 text-sm mb-6">
          {cases.length} case{cases.length !== 1 ? "s" : ""} assigned to you
        </p>

        {/* LOADING */}
        {loading && (
          <p className="text-gray-400 animate-pulse">Loading cases...</p>
        )}

        {/* EMPTY STATE */}
        {!loading && cases.length === 0 && (
          <p className="text-gray-500 text-center mt-20">No cases assigned yet.</p>
        )}

        {/* CASE LIST */}
        <div className="grid gap-4">
          {cases.map((c) => (
            <div
              key={c._id}
              className="bg-white/10 p-4 rounded-xl border border-white/20 hover:border-purple-500/40 transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h2 className="text-lg text-purple-300">
                    {c.patient?.name || "Unknown Patient"}
                  </h2>
                  <p className="text-sm text-gray-400">{c.patient?.email}</p>

                  <p className="mt-2 text-sm text-gray-300">
                    <span className="text-gray-500">Symptoms: </span>
                    {c.symptoms.join(", ")}
                  </p>

                  <p className="text-green-300 mt-1 text-sm">
                    <span className="text-gray-500">AI Prediction: </span>
                    {c.mlPrediction}
                  </p>

                  {c.doctorComment && (
                    <p className="text-blue-300 text-sm mt-1">
                      <span className="text-gray-500">Your note: </span>
                      {c.doctorComment}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      c.status === "reviewed"
                        ? "bg-green-500/20 text-green-400"
                        : "bg-yellow-500/20 text-yellow-400"
                    }`}
                  >
                    {c.status}
                  </span>

                  <button
                    onClick={() => handleOpenCase(c)}
                    className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded text-sm transition"
                  >
                    {c.doctorComment ? "Edit Review" : "Review"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CASE MODAL */}
      {selectedCase && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            // Close on backdrop click
            if (e.target === e.currentTarget) setSelectedCase(null);
          }}
        >
          <div className="bg-gray-900 p-6 rounded-xl w-full max-w-lg border border-white/10">
            <h2 className="text-xl text-purple-300 mb-1">Review Case</h2>
            <p className="text-sm text-gray-500 mb-4">
              Patient: {selectedCase.patient?.name}
            </p>

            <div className="bg-white/5 rounded-lg p-3 mb-4">
              <p className="text-sm text-gray-300 mb-1">
                <span className="text-gray-500">Symptoms: </span>
                {selectedCase.symptoms.join(", ")}
              </p>
              <p className="text-green-300 text-sm">
                <span className="text-gray-500">AI Prediction: </span>
                {selectedCase.mlPrediction}
              </p>
            </div>

            <label className="text-sm text-gray-400 block mb-1">
              Doctor's Comment
            </label>
            <textarea
              placeholder="Enter your diagnosis or notes..."
              className="w-full p-3 bg-black border border-gray-600 rounded focus:border-purple-400 outline-none transition resize-none"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => handleUpdate(selectedCase._id)}
                disabled={updating}
                className={`flex-1 py-2 rounded font-semibold transition ${
                  updating
                    ? "bg-gray-600 cursor-not-allowed"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {updating ? "Saving..." : "Save Review"}
              </button>

              <button
                onClick={() => setSelectedCase(null)}
                className="flex-1 bg-gray-700 hover:bg-gray-600 py-2 rounded transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}