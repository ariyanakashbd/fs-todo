const mongoose = require('mongoose');
const {Schema} = mongoose;

let todoSchema = new Schema({
    task :{
        type : String,
        required : true,
    },
    description :{
        type : String,
    },
    priority :{
        type : String,
         enum: ['high', 'medium', 'low', 'urgent'],
         default : 'medium',
    },
    date:{
        type : Date,
    },
   checklist :{
    type :[
        {
            subTask :{
                type : String,
            },
            checked:{
                type : Boolean,
                default : false,
            },
        }
    ]
   },
   image: String,
   category :{
    type : Schema.Types.ObjectId,
    ref : "Category",
    required : true,
   },
   owner:{
    type : Schema.Types.ObjectId,
    ref : "User",
    required : true,

   },

});

module.exports = mongoose.model("Todo",todoSchema);