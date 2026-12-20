import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../api";

const SLOTS = ["Morning", "After breakfast", "After lunch", "After dinner"];
const today = () => new Date().toLocaleDateString("en-CA");

const REPORTS = [
    { type: "daily", label: "Daily" },
    { type: "month-to-date", label: "Month-to-date" },
    { type: "monthly", label: "Previous month" },
];

const emptyForm = () => ({ reading_date: today(), time_slot: SLOTS[0], value: "" });

function ReportCard({ label, report }) {
    return (
        <div className="report">
            <h3>{label}</h3>
            <p className="muted">{report.from === report.to ? report.from : `${report.from} to ${report.to}`}</p>
            {report.count === 0 ? (
                <p className="empty">No readings for this period yet. 🌱</p>
            ) : (
                <div className="stats">
                    <div><b>{report.highest}</b><span>Highest</span></div>
                    <div><b>{report.lowest}</b><span>Lowest</span></div>
                    <div><b>{report.average}</b><span>Average</span></div>
                    <div><b>{report.count}</b><span>Readings</span></div>
                </div>
            )}
            {report.readings && report.readings.length > 0 && (
                <ul>
                    {report.readings.map((r) => (
                        <li key={r.id}>{r.time_slot}: <b>{r.value}</b> mg/dl</li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default function Dashboard() {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    const [readings, setReadings] = useState([]);
    const [form, setForm] = useState(emptyForm());
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [reportDate, setReportDate] = useState(today());
    const [reports, setReports] = useState({});

    const load = useCallback(async () => {
        try {
            const [r, ...rep] = await Promise.all([
                api.get("/readings"),
                ...REPORTS.map((x) => api.get(`/reports/${x.type}`, { params: { date: reportDate } })),
            ]);
            setReadings(r.data.readings);
            const next = {};
            REPORTS.forEach((x, i) => (next[x.type] = rep[i].data.report));
            setReports(next);
        } catch (err) {
            if (err.response?.status === 401) {
                localStorage.clear();
                navigate("/login");
            }
        }
    }, [reportDate, navigate]);

    useEffect(() => { load(); }, [load]);

    const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        try {
            if (editingId) await api.put(`/readings/${editingId}`, form);
            else await api.post("/readings", form);
            setForm(emptyForm());
            setEditingId(null);
            load();
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    const edit = (r) => {
        setEditingId(r.id);
        setForm({ reading_date: r.reading_date, time_slot: r.time_slot, value: r.value });
        setError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const remove = async (id) => {
        if (!window.confirm("Delete this reading?")) return;
        try {
            await api.delete(`/readings/${id}`);
            load();
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    const logout = () => {
        localStorage.clear();
        navigate("/login");
    };

    return (
        <div className="container">
            <header>
                <h1>🩸 Sweety</h1>
                <div>
                    <span className="muted">Hi, {user.name} </span>
                    <button className="secondary" onClick={logout}>Log out</button>
                </div>
            </header>

            <section className="card">
                <h2>{editingId ? "Edit reading" : "Add reading"}</h2>
                <form onSubmit={submit} className="row">
                    <input type="date" name="reading_date" value={form.reading_date} max={today()} onChange={change} />
                    <select name="time_slot" value={form.time_slot} onChange={change}>
                        {SLOTS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <input type="number" name="value" placeholder="mg/dl" value={form.value} onChange={change} />
                    <button type="submit">{editingId ? "Update" : "Add"}</button>
                    {editingId && (
                        <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyForm()); setError(""); }}>
                            Cancel
                        </button>
                    )}
                </form>
                {error && <div className="error">{error}</div>}
            </section>

            <section className="card">
                <div className="row between">
                    <h2>Reports</h2>
                    <label>Selected date: <input type="date" value={reportDate} max={today()} onChange={(e) => setReportDate(e.target.value)} /></label>
                </div>
                <div className="reports">
                    {REPORTS.map((x) => reports[x.type] && <ReportCard key={x.type} label={x.label} report={reports[x.type]} />)}
                </div>
            </section>

            <section className="card">
                <h2>My readings</h2>
                {readings.length === 0 ? (
                    <p className="empty">No readings yet. Add your first one above. 🌱</p>
                ) : (
                    <table>
                        <thead><tr><th>Date</th><th>Slot</th><th>Value (mg/dl)</th><th></th></tr></thead>
                        <tbody>
                            {readings.map((r) => (
                                <tr key={r.id}>
                                    <td>{r.reading_date}</td>
                                    <td>{r.time_slot}</td>
                                    <td>{r.value}</td>
                                    <td>
                                        <button className="secondary" onClick={() => edit(r)}>Edit</button>{" "}
                                        <button className="danger" onClick={() => remove(r.id)}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </div>
    );
}