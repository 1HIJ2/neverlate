import { Router, type IRouter } from "express";
import healthRouter from "./health";
import assignmentsRouter from "./assignments";
import dashboardRouter from "./dashboard";
import chatRouter from "./chat";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/assignments", assignmentsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/chat", chatRouter);

export default router;
