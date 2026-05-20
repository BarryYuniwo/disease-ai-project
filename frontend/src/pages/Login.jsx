import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", {
        email,
        password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);

      // Role-based redirect
      if (res.data.role === "doctor") {
        navigate("/doctor", { replace: true });
      } else {
        navigate("/predict", { replace: true });
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Login failed. Please check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleLogin();
        }}
        className="bg-white/10 p-8 rounded-xl w-80 backdrop-blur-lg border border-purple-500/20 shadow-lg animate-fadeIn"
      >
        <h2 className="text-2xl mb-1 text-center text-purple-400">Login</h2>
        <p className="text-xs text-gray-500 text-center mb-6">Secure AI Medical System Access</p>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-4 text-red-400 text-sm text-center bg-red-400/10 border border-red-400/20 rounded-lg p-2 animate-fadeIn">
            {error}
          </div>
        )}

        <input
          type="email"
          placeholder="Email"
          required
          className="w-full mb-3 p-2 bg-transparent border border-white/20 rounded focus:border-purple-400 outline-none transition"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          required
          className="w-full mb-5 p-2 bg-transparent border border-white/20 rounded focus:border-purple-400 outline-none transition"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="submit"
          disabled={loading}
          className={`w-full p-2 rounded font-semibold transition transform ${
            loading
              ? "bg-gray-600 cursor-not-allowed"
              : "bg-purple-600 hover:bg-purple-700 hover:scale-105"
          }`}
        >
          {loading ? "Authenticating..." : "Login"}
        </button>

        <p className="text-xs text-gray-500 mt-4 text-center">
          Don't have an account?{" "}
          <Link to="/register" className="text-purple-400 hover:underline">
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}