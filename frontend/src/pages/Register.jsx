import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post("http://localhost:5000/api/auth/register", {
        name,
        email,
        password,
      });

      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRegister();
        }}
        className="bg-white/10 p-6 rounded-xl w-80 backdrop-blur-lg border border-white/20"
      >
        <h2 className="text-2xl mb-1 text-center text-purple-400">Register</h2>
        <p className="text-xs text-gray-500 text-center mb-6">Create your medical account</p>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-4 text-red-400 text-sm text-center bg-red-400/10 border border-red-400/20 rounded-lg p-2">
            {error}
          </div>
        )}

        <input
          type="text"
          placeholder="Full Name"
          required
          className="w-full mb-3 p-2 bg-transparent border border-white/20 rounded focus:border-purple-400 outline-none transition"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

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
          {loading ? "Registering..." : "Register"}
        </button>

        <p className="text-xs text-gray-500 mt-4 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-purple-400 hover:underline">
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}