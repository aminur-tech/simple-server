import { Router } from "express";
import { myOrders, getMyOrder, trackOrder, trackOrderSchema } from "../controllers/order.controller";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.get("/track", validate({ query: trackOrderSchema }), asyncHandler(trackOrder));
router.get("/", authenticate, asyncHandler(myOrders));
router.get("/:id", authenticate, asyncHandler(getMyOrder));

export default router;
