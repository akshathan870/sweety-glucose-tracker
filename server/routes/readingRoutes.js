import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
    createReading, getReadings, updateReading, deleteReading
} from "../controllers/readingController.js";
import { getReport } from "../controllers/reportController.js";

const router = express.Router();
router.use(authMiddleware);

router.get("/readings", getReadings);
router.post("/readings", createReading);
router.put("/readings/:id", updateReading);
router.delete("/readings/:id", deleteReading);
router.get("/reports/:type", getReport);

export default router;