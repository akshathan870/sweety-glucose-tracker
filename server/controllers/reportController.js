import pool from "../config/db.js";

const stats = async (userId, from, to) => {
    const { rows } = await pool.query(
        `SELECT COUNT(*)::int AS count,
                MAX(value) AS highest,
                MIN(value) AS lowest,
                ROUND(AVG(value), 1) AS average
         FROM glucose_readings
         WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
        [userId, from, to]
    );
    const r = rows[0];
    return {
        from,
        to,
        count: r.count,
        highest: r.count ? r.highest : null,
        lowest: r.count ? r.lowest : null,
        average: r.count ? Number(r.average) : null,
    };
};

const parts = (d) => d.split("-").map(Number);
const fmt = (date) => date.toISOString().slice(0, 10);

export const getReport = async (req, res) => {
    try {
        const { type } = req.params;
        const date = req.query.date || new Date().toLocaleDateString("en-CA");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({ success: false, message: "Please select a valid date." });
        }
        const [y, m] = parts(date);
        let from, to;

        if (type === "daily") {
            from = to = date;
        } else if (type === "month-to-date") {
            from = fmt(new Date(Date.UTC(y, m - 1, 1)));
            to = date;
        } else if (type === "monthly") {
            from = fmt(new Date(Date.UTC(y, m - 2, 1)));
            to = fmt(new Date(Date.UTC(y, m - 1, 0)));
        } else {
            return res.status(400).json({ success: false, message: "Unknown report type." });
        }

        const report = await stats(req.user.id, from, to);
        if (type === "daily") {
            const { rows } = await pool.query(
                `SELECT id, time_slot, value FROM glucose_readings
                 WHERE user_id = $1 AND reading_date = $2 ORDER BY created_at`,
                [req.user.id, date]
            );
            report.readings = rows;
        }
        res.json({ success: true, type, report });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Internal server error." });
    }
};