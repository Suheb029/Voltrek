import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import ProtectedRoute from "./components/common/ProtectedRoute";
import "./leafletIconsFix";

const MapPage = lazy(() => import("./pages/stations/MapPage"));
const FindStations = lazy(() => import("./pages/stations/FindStations"));
const PlanRoute = lazy(() => import("./pages/route/PlanRoute"));
const Navigation = lazy(() => import("./pages/navigation/Navigation"));
const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));
const Profile = lazy(() => import("./pages/user/Profile"));
const ProfileTest = lazy(() => import("./pages/user/ProfileTest"));
const TestStandards = lazy(() => import("./pages/testing/TestStandards"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));

function PageLoader() {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
      <CircularProgress />
    </Box>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/find-stations" element={<FindStations />} />
        <Route path="/map" element={<MapPage />} />
        <Route
          path="/plan"
          element={
            <ProtectedRoute>
              <PlanRoute />
            </ProtectedRoute>
          }
        />
        <Route
          path="/navigation"
          element={
            <ProtectedRoute>
              <Navigation />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        {import.meta.env.DEV && (
          <>
            <Route path="/profile-test" element={<ProfileTest />} />
            <Route path="/standards" element={<TestStandards />} />
          </>
        )}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
