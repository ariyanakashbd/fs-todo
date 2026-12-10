const mongoose = require('mongoose');
const {Schema} = mongoose;

const categorySchema = new Schema({
    catName :{
        type : String,
        required : true,
        unique : true,
    },
    color :{
        type : String,
        default: "#3B82F6",
    },
    description:{
        type : String,
    },
    owner:{
    type : Schema.Types.ObjectId,
    ref : "User",
    required : true,
   }

});

module.exports = mongoose.model('Category',categorySchema);