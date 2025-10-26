import {Router} from "express"
import { changePassword, getUser, updateUser } from "../controllers/userController.js"
import { authMiddleware } from "../middlewares/authMiddleware.js"


export const userRouter = Router()

userRouter.get("/",authMiddleware,getUser)
userRouter.put("/change-password",authMiddleware,changePassword)
userRouter.put("/update-user",authMiddleware,updateUser)