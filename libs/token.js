import jwt from "jsonwebtoken";

//Function to generate token
export const createToken = async (id) => {
  const token = jwt.sign({ userId: id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  return token;
};
