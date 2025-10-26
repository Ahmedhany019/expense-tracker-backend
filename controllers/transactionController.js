import { pool } from "../config/db.js"
import {getMonthName} from "../libs/getMonthName.js"
const getTransaction = async(req,res)=>{

    try {
        const today = new Date();
        let _sevenDays = new Date(today);
        _sevenDays.setDate(today.getDate() - 7);
        const sevenDaysAgo = _sevenDays.toISOString().split("T")[0];
        const {df,dt,s} = req.query;
        const {userId} = req.user;
        const startDate = new Date(df ||sevenDaysAgo)
        const endDate = new Date(dt ||new Date())
        const dataQuery = await pool.query(`
            SELECT * FROM transictions WHERE user_id=$1 AND createdat BETWEEN $2 AND $3
            AND (description ILIKE '%'||$4||'%' OR status ILIKE '%'||$4||'%' OR source ILIKE '%'||$4||'%')
            ORDER BY id DESC
        `,[userId,startDate,endDate,s])
        const data =dataQuery.rows[0]
        if(!data || data.length < 1) return res.json("No data found")
        res.json({success:true,data})
    } catch (error) {
        console.log(error.message)
        return res.json({success:false,message:error.message})
    }
    
}
const getDashboardInformation = async (req, res) => {
  try {
    const { userId } = req.user;

    let totalIncome = 0;
    let totalExpense = 0;

    const transactionsResult = await pool.query({
      text: `SELECT type, SUM(amount) AS totalAmount FROM 
    transictions WHERE user_id = $1 GROUP BY type`,
      values: [userId],
    });

    const transactions = transactionsResult.rows;

    transactions.forEach((transaction) => {
      if (transaction.type === "income") {
        totalIncome += transaction.totalamount;
      } else {
        totalExpense += transaction.totalamount;
      }
    });

    const availableBalance = totalIncome - totalExpense;

    // Aggregate transactions to sum by type and group by month
    const year = new Date().getFullYear();
    const start_Date = new Date(year, 0, 1); // January 1st of the year
    const end_Date = new Date(year, 11, 31, 23, 59, 59); // December 31st of the year

    const result = await pool.query({
      text: `
      SELECT 
        EXTRACT(MONTH FROM createdat) AS month,
        type,
        SUM(amount) AS totalAmount 
      FROM 
        transictions 
      WHERE 
        user_id = $1 
        AND createdat BETWEEN $2 AND $3 
      GROUP BY 
        EXTRACT(MONTH FROM createdat), type`,
      values: [userId, start_Date, end_Date],
    });

    //   organise data

    const data = new Array(12).fill().map((_, index) => {
      const monthData = result.rows.filter(
        (item) => parseInt(item.month) === index + 1
      );

      const income =
        monthData.find((item) => item.type === "income")?.totalamount || 0;

      const expense =
        monthData.find((item) => item.type === "expense")?.totalamount || 0;

      return {
        label: getMonthName(index),
        income,
        expense,
      };
    });

    // Fetch last transactions
    const lastTransactionsResult = await pool.query({
      text: `SELECT * FROM transictions WHERE user_id = $1 ORDER BY id DESC LIMIT 5`,
      values: [userId],
    });

    const lastTransactions = lastTransactionsResult.rows;

    // Fetch last accounts
    const lastAccountResult = await pool.query({
      text: `SELECT * FROM accounts WHERE user_id = $1 ORDER BY id DESC LIMIT 4`,
      values: [userId],
    });

    const lastAccount = lastAccountResult.rows;

    res.status(200).json({
      status: "success",
      availableBalance,
      totalIncome,
      totalExpense,
      chartData: data,
      lastTransactions,
      lastAccount,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ status: "failed", message: error.message });
  }
};
const addTransaction = async(req,res)=>{

    try {
        const {userId} = req.user;
        const {account_id} = req.params;
        const {description,source,status,amount} = req.body

        if(!description ||!source||!status||!amount){
            return res.json({success:false,message:"All fields are required"})
        }

        if(Number(amount) < 1){
            return res.json({success:false,message:"Amount must be bigger than 0"})
        }

        const accountInformation = await pool.query(`
            SELECT * FROM accounts WHERE id=$1
        `,[account_id])

        const account = accountInformation.rows[0]
        if(!account || account.length < 1){
            return res.json({success:false,message:"Account not found"})
        }
        if(account.account_balance <1 || account.account_balance < Number(amount) ){
            return res.json({success:false,message:"Transaction failed. Insufficient account balance."})
        }

        await pool.query("BEGIN")
        
        await pool.query(`
            UPDATE accounts SET account_balance=account_balance - $1, updatedat=CURRENT_TIMESTAMP
            WHERE id=$2
            RETURNING *
        `,[Number(amount),account_id])

        await pool.query(`
            INSERT INTO transictions (user_id,description,source,status,amount,type)
            VALUES ($1,$2,$3,$4,$5,$6)
            RETURNING *
        `,[userId,description,source,status,Number(amount),"expense"])
        
        await pool.query("COMMIT")
        
        return res.status(200).json({success:true,message:"Transaction added successfully"})
    } catch (error) {
        console.log(error.message)
        return res.json({success:false,message:error.message})
    }
    
}
const transferMoneyToAccount = async(req,res)=>{

    try {
        const {userId} = req.user;
        const {from_account,to_account,amount} = req.body
        
        if(!(from_account || to_account || amount)){
            return res.json({success:false,message:"All fields are required"})
        }

        const fromAccount = await pool.query(`
            SELECT * FROM accounts WHERE id=$1
        `,[from_account])
        const sender = fromAccount.rows[0]

        if(!sender){
            return res.json({success:false,message:"Account not found"})
        }

        if(sender.account_balance < amount){
            return res.json({success:false,message:"Transaction failed. Insufficient account balance."})
        }

        const toAccount = await pool.query(`
            SELECT * FROM accounts WHERE id=$1
        `,[to_account])
        const receiver = toAccount.rows[0]

        await pool.query(`BEGIN`)

            await pool.query(`
            UPDATE accounts SET account_balance = account_balance - $1, updatedat=CURRENT_TIMESTAMP WHERE id=$2
            RETURNING *
            `,[amount,from_account])

            
            await pool.query(`
                UPDATE accounts SET account_balance = account_balance + $1, updatedat=CURRENT_TIMESTAMP WHERE id=$2
                RETURNING *
                `,[amount,to_account])
                
            const description = `Transfer from ${sender.account_name} To ${receiver.account_name}`
            
            await pool.query(`
                INSERT INTO transictions (userId,description,status,source,amount,type)
                VALUES ($1,$2,$3,$4,$5,$6)
                `,[userId,description,"completed",sender.account_name,Number(amount),"expense"])
                
            const description1 = `Received from ${receiver.account_name} - ${sender.account_name}`
            await pool.query(`
                INSERT INTO transictions (userId,description,status,source,amount,type)
                VALUES ($1,$2,$3,$4,$5,$6)
                `,[userId,description1,"completed",sereceivernder.account_name,Number(amount),"expense"])

        await pool.query(`COMMIT`)
        
        return res.status(200).json({success:true,message:"Transfer completed successfully"})
    } catch (error) {
        console.log(error.message)
        return res.json({success:false,message:error.message})
    }
    
}

export { getTransaction,getDashboardInformation,addTransaction,transferMoneyToAccount}
