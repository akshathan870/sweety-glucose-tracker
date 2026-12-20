import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../api";

export default function Auth() {
    const [mode, setMode] = useState("login");
    const [form, setForm] = useState({ name: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [info, setInfo] = useState("");
    const navigate = useNavigate();

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setInfo("");
        try {
            if (mode === "register") {
                await api.post("/auth/register", form);
                setInfo("Registration successful! Please log in.");
                setMode("login");
                return;
            }
            const { data } = await api.post("/auth/login", {
                email: form.email,
                password: form.password,
            });
            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));
            navigate("/");
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    return (
        <div className="card auth">
            <h1>🩸 Sweety</h1>
            <p className="muted">Blood Glucose Tracker</p>
            <h2>{mode === "login" ? "Log in" : "Create account"}</h2>
            <form onSubmit={submit}>
                {mode === "register" && (
                    <input name="name" placeholder="Name" value={form.name} onChange={change} />
                )}
                <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} />
                <input name="password" type="password" placeholder="Password (min 8 characters)" value={form.password} onChange={change} />
                {error && <div className="error">{error}</div>}
                {info && <div className="success">{info}</div>}
                <button type="submit">{mode === "login" ? "Log in" : "Register"}</button>
            </form>
            <p className="muted">
                {mode === "login" ? "No account? " : "Already registered? "}
                <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === "login" ? "register" : "login"); setError(""); }}>
                    {mode === "login" ? "Register" : "Log in"}
                </a>
            </p>
        </div>
    );
}