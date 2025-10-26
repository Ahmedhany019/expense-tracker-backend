import {Router} from "express"
import { getTransaction,getDashboardInformation,addTransaction,transferMoneyToAccount} from "../controllers/transactionController.js"
import { authMiddleware } from "../middlewares/authMiddleware.js"


export const transactionRouter = Router()

transactionRouter.get("/",authMiddleware,getTransaction)
transactionRouter.get("/dashboard",authMiddleware,getDashboardInformation)
transactionRouter.post("/add-transaction/:account_id",authMiddleware,addTransaction)
transactionRouter.put("/transfer-money",authMiddleware,transferMoneyToAccount)