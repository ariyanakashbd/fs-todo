require('dotenv').config();
const express = require('express');
const route = express();
const cors = require('cors');
route.use(express.json());
route.use(cors());
const dbConnect = require('./config/mongodb');

const {registrationController} = require('./controller/registration');
const {emailVerify} = require('./controller/otpVerification');
const {loginController} = require('./controller/login');
const forgotPassword = require('./controller/forgotController');
const resetPassword = require('./controller/resetPassword');
const todoCreate = require('./controller/todoCreateController');
const adminMidllware = require('./midlleware/adminMidllware');
const createCategoryConterller = require('./controller/categoryController');

//User API=========================================
route.post('/registration', registrationController);
route.post('/email-verify',emailVerify);
route.post('/login',loginController);
route.post('/forgot-password/:email',forgotPassword);
route.post('/reset-password/:token',resetPassword);
route.post('/resend-otp/:email',resetPassword);

//Todo Create API==================================
route.post('/todo-create', adminMidllware,todoCreate);
route.post('/create-category', adminMidllware,createCategoryConterller);


route.get('/',(req,res) =>{
    res.status(200).send('Hello World')
})
dbConnect();
let port = process.env.PORT || 5000;
route.listen(port, ()=>{
    console.log('Server Running');
    
});
