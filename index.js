import express from "express"
import "dotenv/config"
import cors from "cors"
import {router} from "./routes/authRoutes.js"
import { userRouter } from "./routes/userRoute.js"
import { accountRouter } from "./routes/accountRoute.js"
import { transactionRouter } from "./routes/transactionRoute.js"
//Configuration
const PORT = process.env.PORT
const app = express()
//Middlewares
app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(cors())

//Routes
app.use("/api/v1",router)
app.use("/api/v1/user",userRouter)
app.use("/api/v1/account",accountRouter)
app.use("/api/v1/transaction",transactionRouter)

app.use((req,res)=>{
    res.json({message:"No routes found"})
})

app.listen(PORT,()=>{
    console.log("server runing on port"+PORT)
})