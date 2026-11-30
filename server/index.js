require('dotenv').config();
const express = require('express');
const route = express();
const cors = require('cors');
route.use(express.json());
route.use(cors());
const dbConnect = require('./config/mongodb');
dbConnect();
const {registrationController} = require('./controller/registration');
const {emailVerify} = require('./controller/otpVerification');
const {loginController} = require('./controller/login');


route.post('/registration', registrationController);
route.post('/email-verify',emailVerify);
route.post('/login',loginController);


route.get('/',(req,res) =>{
    res.status(200).send('Hello World')
})

let port = process.env.PORT || 5000
route.listen(port, ()=>{
    console.log('Server Running');
    
});
