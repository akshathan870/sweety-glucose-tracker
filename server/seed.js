import bcrypt from "bcrypt";
import pool from "./config/db.js";

const SLOTS = ["Morning", "After breakfast", "After lunch", "After dinner"];

const fmt = (d) => d.toLocaleDateString("en-CA");

const run = async () => {
    const email = "demo@sweety.com";
    const hash = await bcrypt.hash("Demo1234", 12);

    await pool.query("DELETE FROM users WHERE email = $1", [email]);
    const { rows } = await pool.query(
        "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id",
        ["Demo User", email, hash]
    );
    const userId = rows[0].id;

    // Readings for the last 45 days (covers this month and the previous month)
    let count = 0;
    for (let i = 0; i < 45; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const date = fmt(d);
        const howMany = 2 + Math.floor(Math.random() * 3); // 2 to 4 readings
        for (let s = 0; s < howMany; s++) {
            const base = s === 0 ? 100 : 140; // fasting lower, after meals higher
            const value = base + Math.floor(Math.random() * 50);
            await pool.query(
                `INSERT INTO glucose_readings (user_id, reading_date, time_slot, value)
                 VALUES ($1, $2, $3, $4)`,
                [userId, date, SLOTS[s], value]
            );
            count++;
        }
    }

    console.log(`Seeded demo user (${email} / Demo1234) with ${count} readings.`);
    await pool.end();
};

run().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
});