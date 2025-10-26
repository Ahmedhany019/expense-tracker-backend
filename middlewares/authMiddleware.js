import jwt from "jsonwebtoken";

export const authMiddleware = async (req, res, next) => {

    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith("Bearer")) {
      return res.json({ success: false, message: "Not authorized" });
    }
    const token = authorization.split(" ")[1]

  try {
    const userToken = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
        userId: userToken.userId
    }

    next()
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};
