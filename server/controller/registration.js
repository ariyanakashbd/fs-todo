const User = require('../models/registartionModel');
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const bcrypt = require('bcrypt');
const {sendMail} = require('../utils/nodemailer');
const otpGenerator = require('otp-generator');
const jwt = require('jsonwebtoken');

const registrationController = async (req,res) => {

    let { fullname, email, password, confirmPassword, terms } = req.body;
    
    if(!fullname && !email && !password && !terms && !confirmPassword){
        return res.status(400).json({
            success : false,
            message : 'Please fill the all filed'
        });
    };

    let errors = {};

    if(!fullname){
        errors.name = 'Please Enter Your Full Name';
    };

    if(!email){
        errors.email = 'Please Enter Your Email';
    };

    if(!password){
        errors.password = 'Please Enter Your Password';
    }

    if(!confirmPassword){
        errors.confirmPassword = 'Please Confirm Your Password';
    };

    if(!terms){
        errors.terms = 'Please Accept The Terms & Conditions';
    };

    if(Object.keys(errors).length > 0){
        return res.status(400).json({
            success : false,
            message :Object.values(errors).join(', ')
        });
    };
    
    if(password !== confirmPassword){
        return res.status(400).json({
            success : false,
            message : 'Dont match confirm password'
        });
    };

    if(!emailRegex.test(email)){
        return res.status(400).json({
            success : false,
            message : 'Enter your valid email'
        });
    };

    let userCheck = await User.findOne({email : email});

    if(userCheck){
        return res.status(400).json({
            success : false,
            message : 'user already exist'
        });
    };
    

//hash pasword=======
   
     const hashPassword = await bcrypt.hash(password,10);


     // otp generator===========

     const otp = otpGenerator.generate(6,{
        upperCaseAlphabets: false,
        lowerCaseAlphabets:false,
        specialChars : false,
        digits : true,
     });

    const user = await User.create({

        fullname,
        email,
        password : hashPassword,
        terms,
        otp : otp
    });

  
    // JWT token ==============

    const token = jwt.sign({
        email : email,
    },process.env.JWT_SECRET,{
        expiresIn : "1h"
    });


    await sendMail(email,otp,token);
    
    return res.status(200).json({
        success : true,
        message : "Registration Done",
        data : {
            fullname,
            email
        }
    });

};

module.exports = {registrationController};