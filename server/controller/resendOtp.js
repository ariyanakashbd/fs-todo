const nodemailer = require('nodemailer');
const otpGenerator = require('otp-generator');
const User = require('../models/registartionModel');

const transporter = nodemailer.createTransport({
  service: "gmail",
  port: 587,
  secure: false, // use STARTTLS (upgrade connection to TLS after connecting)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const resendOtp = async (req,res) =>{
    const {email} = req.body;

    const existUser = await User.findOne({email : email});

    if(!existUser){
        return res.status(400).json({
            success :false,
            message : 'User Not Found',
        });
    };

    const otp = otpGenerator.generate(6,{
        upperCaseAlphabets : false,
        lowerCaseAlphabets : false,
        specialChars:false,
        digits : true,
    });

    try {
  const info = await transporter.sendMail({
    from: `"Ariyan Akash" <${process.env.SMTP_USER}>`, // sender address
    to: email, // list of recipients
    subject: "Hello", // subject line
    text: "Hello world?", // plain text body
    html: `<b>${otp}</b>`, // HTML body
  });

  console.log("Message sent: %s", info.messageId);
  // Preview URL is only available when using an Ethereal test account
  console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));

   existUser.otp = otp;
   await existUser.save()
} catch (err) {
  console.error("Error while sending mail:", err);
}


};
module.exports = resendOtp;