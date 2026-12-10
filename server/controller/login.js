const User = require('../models/registartionModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const loginController = async (req,res) =>{
    let {email,password} = req.body;
    if(!email){
        return res.status(400).json({
            success : false,
            message : 'Please Enter Your Email'
        });
    };
   
    if(!password){
        return res.status(400).json({
            success : false,
            message : 'Please Enter Your Password'
        });
    };

    const userFind = await User.findOne({email : email});

    const accessToken = jwt.sign({
             fullname : userFind.fullname,
             email : userFind.email,
             isVerify : userFind.isVerify,
             role : userFind.role
    },process.env.JWT_SECRET,{
        expiresIn : "10d"
    });
    if(!userFind){
        return res.status(400).json({
            success : false,
            message : 'Invalid Email Or Password',
        });
    };

  
// hashPassword compare=======

    const passwordCheck = await bcrypt.compare(password,userFind.password);

    if(!passwordCheck){
        return res.status(400).json({
            success : false,
            message : 'Invalid Email Or Password'
        });
    };

    res.status(200).json({
        success : true,
        message : 'You have successfully logged in. Welcome back!',
       accessToken : accessToken,
    });

};

module.exports = {loginController}
