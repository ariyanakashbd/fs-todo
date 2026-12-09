const User = require('../models/registartionModel');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const resetPassword = async (req,res)=>{

    const {token} = req.params;
    let {newPassword, confirmPassword} = req.body;


    if(!newPassword || !confirmPassword){
        return res.status(400).json({
            success : false,
            message : 'Please Enter Your Password',
        });
    };

    if(newPassword !== confirmPassword){
        return res.status(400).json({
            success : false,
            message : 'Confirm Password Not Match',

        });
    };


    const decoded = jwt.verify(token,process.env.JWT_SECRET);

    const existUser = await User.findOne({email :decoded.email});

    if(!existUser){
        return res.status(400).json({
            success : false,
            message : 'User Not Found',
        });
    };

    const passwordHash = await bcrypt.hash(newPassword,10);

    existUser.password = passwordHash;
    await existUser.save();
    res.status(200).json({
        success : true,
        message : "password Updated",
    });


};

module.exports = resetPassword;