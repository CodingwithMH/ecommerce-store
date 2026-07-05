import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";

const BASE_URI = import.meta.env.VITE_BACKEND_URI;

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const token = searchParams.get("token");

  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("We are verifying your email address. Please hold on...");

  useEffect(() => {
    const triggerVerification = async () => {
      if (!token) {
        setStatus("error");
        setMessage("The verification token is missing or malformed.");
        toast.error("Invalid token link.");
        return;
      }

      try {
        // Pointing to your backend verification route
        const response = await axios.get(`${BASE_URI}/api/auth/verify-email`, {
          params: { token },
        });

        setStatus("success");
        setMessage(response.data.message || "Email verified successfully!");
        toast.success("Verification successful! Redirecting to login...");

        // Automatically redirect to login page after a brief 3-second window
        setTimeout(() => {
          navigate("/login");
        }, 3000);
      } catch (error) {
        setStatus("error");
        const errorMsg = error.response?.data?.message || "Something went wrong during verification.";
        setMessage(errorMsg);
        toast.error(errorMsg);
      }
    };

    triggerVerification();
  }, [token, navigate]);

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 font-sans px-4">
      <div className="bg-white p-8 md:p-12 rounded-xl shadow-md text-center max-w-md w-full border border-gray-100">
        
        {/* Loading / Verifying State */}
        {status === "verifying" && (
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-3">Verifying Account</h2>
            <p className="text-gray-600 text-sm leading-relaxed">{message}</p>
          </div>
        )}

        {/* Success State */}
        {status === "success" && (
          <div className="flex flex-col items-center">
            <div className="text-5xl text-green-600 mb-3">✓</div>
            <h2 className="text-2xl font-bold text-green-600 mb-2">Success!</h2>
            <p className="text-gray-600 text-sm leading-relaxed mb-4">{message}</p>
            <span className="text-xs text-gray-400 mb-4 block">Redirecting to Login shortly...</span>
            <button 
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 px-6 rounded-md transition-colors duration-200"
              onClick={() => navigate("/login")}
            >
              Proceed to Login
            </button>
          </div>
        )}

        {/* Error State */}
        {status === "error" && (
          <div className="flex flex-col items-center">
            <div className="text-5xl text-red-600 mb-3">✕</div>
            <h2 className="text-2xl font-bold text-red-600 mb-2">Verification Failed</h2>
            <p className="text-gray-600 text-sm leading-relaxed mb-6">{message}</p>
            <button 
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium py-2.5 px-6 rounded-md border border-gray-300/70 transition-colors duration-200"
              onClick={() => navigate("/signup")}
            >
              Back to Registration
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default VerifyEmail;