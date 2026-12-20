import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

// Return DATE columns as plain "YYYY-MM-DD" strings (avoids timezone shifts)
pg.types.setTypeParser(1082, (value) => value);

const { Pool } = pg;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
});

pool.on("error", (error) => {
    console.error("Unexpected database error:", error);
});

export default pool;