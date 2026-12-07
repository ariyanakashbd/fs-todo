const nodemailer = require("nodemailer");

const sendMail = async (email,otp,token) =>{
    const transporter = nodemailer.createTransport({
  service: "gmail",
  port: 587,
  secure: false, 
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

try {
  const info = await transporter.sendMail({
    from: `"Ariyan Akash" <${process.env.SMTP_USER}>`, 
    to:email, 
    subject: "Hello", 
    html: `<p>Your OTP </p>
    <h1>${otp}</h1> 
    <a href="http://localhost:3000/verify-email/${token}">Click Here</a>`
  });

  console.log("Message sent: %s", info.messageId);
  console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
} catch (err) {
  console.error("Error while sending mail:", err);
}
};

module.exports = {sendMail};