import { useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const role = localStorage.getItem("role");

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="w-full bg-black/80 backdrop-blur-md border-b border-purple-500/20 p-4 flex justify-between items-center shadow-lg">

      <h1
        onClick={() => navigate("/")}
        className="text-purple-400 font-bold cursor-pointer tracking-widest hover:scale-105 transition"
      >
        AI MED SYSTEM
      </h1>

      <div className="flex gap-4 items-center">

        {role === "patient" && (
          <>
            <button
              onClick={() => navigate("/predict")}
              className="hover:text-purple-400 transition"
            >
              New Diagnosis
            </button>

            <button
              onClick={() => navigate("/dashboard")}
              className="hover:text-purple-400 transition"
            >
              My Cases
            </button>
          </>
        )}

        {role === "doctor" && (
          <button
            onClick={() => navigate("/doctor")}
            className="hover:text-purple-400 transition"
          >
            Doctor Panel
          </button>
        )}

        <button
          onClick={handleLogout}
          className="bg-red-600 px-3 py-1 rounded hover:bg-red-700 transition transform hover:scale-105"
        >
          Logout
        </button>

      </div>
    </div>
  );
}