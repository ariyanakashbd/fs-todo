const User = require('../models/registartionModel');
const jwt = require('jsonwebtoken');
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  port: 587,
  secure: false, // use STARTTLS (upgrade connection to TLS after connecting)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const forgotPassword = async (req,res) =>{
    let {email} = req.params;
    
 
    // email = email.trim().toLowerCase();

    let existUser = await User.findOne({email : email});
    if(!existUser){
       return res.status(400).json({
            success : false,
            message : 'User Not Found',
        });
    };
    const token = jwt.sign({
        email : email,
    },process.env.JWT_SECRET,{
        expiresIn : '1d',
    });

    try {
    const info = await transporter.sendMail({
        from: `"Ariyan Akash" <${process.env.SMTP_USER}>`,
        to: email,
        subject: "Hello",
        text: "Hello world?",
        html: `<a href="http://localhost:3000/forgot/${token}"> hello token </a>`,
    });

    // Preview URL is only available for Ethereal test accounts
    console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
     console.log("Message sent: %s", info.messageId);

    return res.status(200).json({
    success : true,
    message : 'Please check Your Email'
   });

  }
    catch (err) {
    console.error("Error while sending mail:", err);
    }
   
};
module.exports = forgotPassword;