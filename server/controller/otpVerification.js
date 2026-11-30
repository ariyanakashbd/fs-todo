const User = require('../models/registartionModel');
const jwt = require('jsonwebtoken');


const emailVerify = async (req,res) =>{

  const {token,otp} = req.body;
  if(!token){
    return res.status(400).json({
      success : false,
      message : 'Invalid Token',
    });
  };

  const decoded = jwt.verify(token,process.env.JWT_SECRET);

  const data = await User.findOne({email: decoded.email});
  if(!data){
    return res.status(400).json({
      success : false,
      message : 'User Not Found',
    });
  };
  if(data.otp == otp){
    await User.findOneAndUpdate({email:decoded.email},{isVerify: true , otp : ''});
  }else{
    return res.status(400).json({
      success : false,
      message : 'Invalid Otp',
    });
  };
  res.status(200).json({
    success : true,
    message : 'User Verifyd '
  });
};
module.exports = {emailVerify};
    