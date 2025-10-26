import {Router} from "express"
import { getAccount, createAccount,addMoney} from "../controllers/accountController.js"
import { authMiddleware } from "../middlewares/authMiddleware.js"


export const accountRouter = Router()

accountRouter.get("/:id",authMiddleware,getAccount)
accountRouter.post("/create",authMiddleware,createAccount)
accountRouter.post("/add-money/:id",authMiddleware,addMoney)