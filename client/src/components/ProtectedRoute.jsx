import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

const ProtectedRoute = ({ children }) => {
  const navigate = useNavigate();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!token || !user) {
      navigate("/login");
      return;
    }
  }, [token, user, navigate]);

  return <>{children}</>;
};

export default ProtectedRoute;
