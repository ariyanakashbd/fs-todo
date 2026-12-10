const mongoose = require('mongoose');
const {Schema} = mongoose;


const registrationSchema = new Schema({
    fullname:{
        type : String,
        required : true,
    },
    email :{
        type : String,
        required :true,
        lowercase : true,
        unique : true
    },
    password :{
        type : String,
        required: true,
        minlength : 6,
    },
    terms:{
        type : Boolean,
        required : true,
        default: false,
    },
    otp:{
        type : String,
        default : ""
    },
    isVerify :{
        type : Boolean,
        default : false,
    },
    role:{
        type : String,
        enum : ["admin","viewer","editor"],
        default : "viewer",
    },

},{
    timestamps:true,
});

module.exports = mongoose.model('User',registrationSchema);