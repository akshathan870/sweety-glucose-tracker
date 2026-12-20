import pool from "../config/db.js";

const SLOTS = ["Morning", "After breakfast", "After lunch", "After dinner"];

const todayString = () => new Date().toLocaleDateString("en-CA");

// "a Morning" / "an After lunch"
const withArticle = (slot) => `${/^[aeiou]/i.test(slot) ? "an" : "a"} ${slot}`;

const validate = ({ value, time_slot, reading_date }) => {
    if (value === undefined || value === null || value === "") {
        return "Please enter a glucose value.";
    }
    const num = Number(value);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
        return "Value must be between 40 and 600 mg/dl.";
    }
    if (!SLOTS.includes(time_slot)) {
        return "Please select a valid time slot.";
    }
    if (!reading_date || !/^\d{4}-\d{2}-\d{2}$/.test(reading_date) ||
        Number.isNaN(Date.parse(reading_date))) {
        return "Please select a valid date.";
    }
    if (reading_date > todayString()) {
        return "Date cannot be in the future.";
    }
    return null;
};

const fail = (res, status, message) =>
    res.status(status).json({ success: false, message });

const checkLimits = async (userId, date, slot, excludeId = null) => {
    const params = [userId, date];
    let extra = "";
    if (excludeId) {
        params.push(excludeId);
        extra = "AND id <> $3";
    }
    const { rows } = await pool.query(
        `SELECT time_slot FROM glucose_readings
         WHERE user_id = $1 AND reading_date = $2 ${extra}`,
        params
    );
    if (rows.some((r) => r.time_slot === slot)) {
        return `You already have ${withArticle(slot)} reading for this date.`;
    }
    if (rows.length >= 4) {
        return "You can add only 4 readings per day.";
    }
    return null;
};

export const createReading = async (req, res) => {
    try {
        const { value, time_slot, reading_date } = req.body;
        const error = validate({ value, time_slot, reading_date });
        if (error) return fail(res, 400, error);

        const limitError = await checkLimits(req.user.id, reading_date, time_slot);
        if (limitError) return fail(res, 409, limitError);

        const { rows } = await pool.query(
            `INSERT INTO glucose_readings (user_id, reading_date, time_slot, value)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [req.user.id, reading_date, time_slot, Number(value)]
        );
        res.status(201).json({ success: true, reading: rows[0] });
    } catch (err) {
        console.error(err);
        if (err.code === "23505") {
            return fail(res, 409, `You already have ${withArticle(req.body.time_slot)} reading for this date.`);
        }
        fail(res, 500, "Internal server error.");
    }
};

export const getReadings = async (req, res) => {
    try {
        const { date } = req.query;
        const params = [req.user.id];
        let where = "WHERE user_id = $1";
        if (date) {
            params.push(date);
            where += " AND reading_date = $2";
        }
        const { rows } = await pool.query(
            `SELECT * FROM glucose_readings ${where}
             ORDER BY reading_date DESC, created_at DESC`,
            params
        );
        res.json({ success: true, readings: rows });
    } catch (err) {
        console.error(err);
        fail(res, 500, "Internal server error.");
    }
};

export const updateReading = async (req, res) => {
    try {
        const { value, time_slot, reading_date } = req.body;
        const error = validate({ value, time_slot, reading_date });
        if (error) return fail(res, 400, error);

        const existing = await pool.query(
            "SELECT id FROM glucose_readings WHERE id = $1 AND user_id = $2",
            [req.params.id, req.user.id]
        );
        if (existing.rows.length === 0) return fail(res, 404, "Reading not found.");

        const limitError = await checkLimits(req.user.id, reading_date, time_slot, req.params.id);
        if (limitError) return fail(res, 409, limitError);

        const { rows } = await pool.query(
            `UPDATE glucose_readings
             SET reading_date = $1, time_slot = $2, value = $3
             WHERE id = $4 AND user_id = $5 RETURNING *`,
            [reading_date, time_slot, Number(value), req.params.id, req.user.id]
        );
        res.json({ success: true, reading: rows[0] });
    } catch (err) {
        console.error(err);
        fail(res, 500, "Internal server error.");
    }
};

export const deleteReading = async (req, res) => {
    try {
        const { rowCount } = await pool.query(
            "DELETE FROM glucose_readings WHERE id = $1 AND user_id = $2",
            [req.params.id, req.user.id]
        );
        if (rowCount === 0) return fail(res, 404, "Reading not found.");
        res.json({ success: true, message: "Reading deleted." });
    } catch (err) {
        console.error(err);
        fail(res, 500, "Internal server error.");
    }
};