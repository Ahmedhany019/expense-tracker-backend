import { pool } from "../config/db.js"

const getAccount = async(req,res)=>{

    try {
        const {userId} = req.user
        if(!userId){
            return res.json({success:false,message:"id not found"})
        }
        const getAccount = await pool.query(`
            SELECT * FROM accounts WHERE user_id=$1
        `,[userId])
        const account =getAccount.rows[0]
        return res.json({success:true,account})
    } catch (error) {
        console.log(error.message)
        return res.json({success:false,message:error.message})
    }
    
}

const createAccount = async(req,res)=>{
    const {userId} = req.user
    const {accountName,accountNumber,amount} = req.body
    let amountNumber = Number(amount)
    if(!userId){
        return res.json({success:false,message:"id not found"})
    }
    if(!accountName || !accountNumber || !amount){
        return res.json({success:false,message:"All fields are require"})
    }

    try {
        let account = await pool.query(`
            SELECT * FROM accounts WHERE account_name=$1 AND user_id=$2
            `,[accountName,userId])
        const isExist = account.rows[0]
        if(isExist){
            return res.json({success:false,message:"account already exist"})
        }
        const createAcc = await pool.query(`
            INSERT INTO accounts (user_id,account_name,account_number,account_balance)
            VALUES ($1,$2,$3,$4)
            RETURNING *
            `,[userId,accountName,accountNumber,amountNumber])
        const newAccount = createAcc.rows[0]
        const userAccounts = Array.isArray(accountName)?accountName :[accountName]
        const updateUserAccount = await pool.query(`
            UPDATE users SET accounts= array_cat(accounts,$1), updatedat=CURRENT_TIMESTAMP WHERE id=$2
            RETURNING *
            `,[userAccounts,userId])

        const description = newAccount.account_name +"(initial deposit)"

        const initialDeposit = await pool.query(`
            INSERT INTO transictions (user_id,description,status,amount,type,source)
            VALUES ($1,$2,$3,$4,$5,$6)
            RETURNING *
            `,[userId,description,"complete",amountNumber,"income",newAccount.account_name])

        return res.json(
            {success:true,
            message:newAccount.account_name + " Account created successfully",
            data:newAccount
            })
    } catch (error) {
        console.log(error.message)
        return res.json({success:false,message:error.message})
    }

}

const addMoney = async(req,res)=>{
    try {
        const {userId} = req.user;
        const {amount} = req.body
        const {id} = req.params
        const newAmount = Number(amount)

        const updateBalance = await pool.query(`
            UPDATE accounts SET account_balance = (account_balance + $1), updatedat =CURRENT_TIMESTAMP
            WHERE id=$2 AND user_id = $3
            RETURNING *
        `,[newAmount,id,userId])
        if (updateBalance.rowCount === 0) {
        return res.status(403).json({
            success: false,
            message: "Unauthorized or account not found"
        })
        }
        const result = updateBalance.rows[0]
        const description = result.account_name + " (Deposit)"

        const transactionDeposit = await pool.query(`
            INSERT INTO transictions (user_id,amount,type,status,description,source)
            VALUES($1,$2,$3,$4,$5,$6)
            RETURNING *
        `,[userId,newAmount,"income",'complete',description,result.account_name])
        
        return res.status(200).json({
            success:true,
            message:"Operation completed successfully",
            data:result
        })
    } catch (error) {
        console.log(error.message)
        return res.json({success:false,message:error.message})
    }

}


export { getAccount, createAccount,addMoney}