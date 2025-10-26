import { pool } from "../config/db.js";
import { comparePassword, hashPassword } from "../libs/hashPassword.js";
import { createToken } from "../libs/token.js";

const register = async (req, res) => {
  const { firstname, lastname, email, password} = req.body;
  //condition fields required
  if (!firstname || !lastname || !email || !password ) {
    return res.json({ success: false, message: "all fields required" });
  }
  try {
    //create is user exist variable
    const userExist = await pool.query(`SELECT * FROM users WHERE email=$1`, [
      email,
    ]);
    //condition for check if user exist
    if (userExist.rows.length > 0) {
      return res
        .status(400)
        .json({ success: false, message: "email already exist" });
    }
    //Hashing the password
    const hashedPassword = await hashPassword(password);
    //create user
    const newUser = await pool.query(
      `INSERT INTO users (firstname,lastname,email,password)
      VALUES ($1,$2,$3,$4)
      RETURNING id,firstname,lastname,password`,
      [firstname, lastname, email, hashedPassword]
    );
    return res.status(200).json({
      success: true,
      message: "user successfully added",
      newUser: newUser.rows[0],
    });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    // check if user not exist
    if (!email || !password) {
      return res.json({
        success: false,
        message: "email and password required",
      });
    }
    //Get the user's email and check if exist
    const result = await pool.query(`SELECT * FROM users WHERE email=$1`, [
      email,
    ]);
    const user = result.rows[0];
    if (!user || user.length < 1) {
      return res.status(401).json({ success: false, message: "invalid email or password" });
    }
    //Check if the password match
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "invalid email or password" });
    }
    //Create token
    const token =await createToken(user.id);
    return res.json({ success: true, data: user, token });
  } catch (error) {
    console.log(error);
  }
};

export { register, login };
