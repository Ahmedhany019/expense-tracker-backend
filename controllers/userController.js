import { pool } from "../config/db.js"
import { comparePassword, hashPassword } from "../libs/hashPassword.js"


const getUser = async(req,res)=>{
    const {userId} = req.user
    if(!userId) return res.json({success:false,message:"No id found"})
    try {
        const getUser = await pool.query(`SELECT * FROM users WHERE id=$1`,[userId])
        const user = getUser.rows[0]
        if(!user) return res.json({success:false,message:"No user found"})
        return res.json({success:true,user})
    } catch (error) {
        console.log(error.message)
        return res.json({ success: false, message: error.message });
    }
}

const updateUser = async(req,res)=>{
    const {userId} = req.user
    const {firstname,lastname,email} = req.body
    if(!userId) return res.json({success:false,message:"No id found"})
    if(!firstname && !lastname && !email){
        return res.json({success:false,message:"Nothing changed"})
    }
    try {
        const updatedUser = await pool.query(`
            UPDATE users
            SET firstname = $2,lastname = $3,email = $4 WHERE id=$1
            RETURNING *
        `,[userId,firstname,lastname,email])
        const user = updatedUser.rows[0]
        if(!user) return res.json({success:false,message:"No user found"})
        return res.json({success:true,user})
    } catch (error) {
        console.log(error.message)
        return res.json({ success: false, message: error.message });
    }
}

const changePassword = async(req,res)=>{
    try {
        const {userId} = req.user
        const {currentPassword,newPassword,confirmPassword} = req.body
        //Check id user exist
        if(!userId) return res.json({success:false,message:"No id found"})
        //make valid form
        if(!currentPassword && !newPassword && !confirmPassword){
            return res.json({success:false,message:"All fields are require"})
        }
        //Check if the password doesn't change
        if(currentPassword === newPassword){
            return res.json({success:false,message:"it's the same password"})
        }
        //Check if the new password doesn't match
        if(newPassword !==confirmPassword){
            return res.json({success:false,message:"Password should be match"})
        }
        //Get password from database
        const getUserPassword = await pool.query(`
            SELECT * FROM users WHERE id=$1
        `,[userId])
        const userPassword = getUserPassword.rows[0]
        // Check if they match
        const isMatch = await comparePassword(currentPassword,userPassword.password)
        if(!isMatch){
            return res.json({success:false,message:"Wrong Password"})
        }
        //Hash the new password
        const hashedPassword =await hashPassword(newPassword)
        //update new password from database
        const updatedPassword = await pool.query(`
            UPDATE users 
            SET password=$1 WHERE id=$2
            RETURNING password
        `,[hashedPassword,userId])
        return res.json({success:true,data:updatedPassword.rows[0],message:"user updated successfully"})
    } catch (error) {
        console.log(error.message)
        return res.json({ success: false, message: error.message });
    }
}


export {changePassword,updateUser,getUser}