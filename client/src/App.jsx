import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import "./App.css";

const Private = ({ children }) =>
    localStorage.getItem("token") ? children : <Navigate to="/login" />;

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Auth />} />
                <Route path="/" element={<Private><Dashboard /></Private>} />
            </Routes>
        </BrowserRouter>
    );
}