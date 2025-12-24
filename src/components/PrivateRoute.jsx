import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CircularProgress, Box } from "@mui/material";
import OrgSelector from "../pages/OrgSelector"; // ADD THIS

const PrivateRoute = ({ requiredRole = null }) => {
  const { currentUser, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  // If user is not logged in, redirect to login
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Bypass organisation selection for now
  // const companyId = localStorage.getItem("currentCompanyId");
  // if (!companyId) {
  //   return <OrgSelector />;
  // }

  // If role is required and user doesn't have it, redirect to appropriate dashboard
  if (requiredRole === "admin" && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  // If user is logged in and has the required role (if any), render the child routes
  return <Outlet />;
};

export default PrivateRoute;
