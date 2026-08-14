import { Routes, Route } from "react-router-dom";
import MapPage from "./pages/stations/MapPage";
import FindStations from "./pages/stations/FindStations";
import PlanRoute from "./pages/route/PlanRoute";
import Navigation from "./pages/navigation/Navigation";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Profile from "./pages/user/Profile";
import ProfileTest from "./pages/user/ProfileTest";
import TestStandards from "./pages/testing/TestStandards";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import "./leafletIconsFix";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/find-stations" element={<FindStations />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/plan" element={<PlanRoute />} />
      <Route path="/navigation" element={<Navigation />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/profile-test" element={<ProfileTest />} />
      <Route path="/standards" element={<TestStandards />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
    </Routes>
  );
}
