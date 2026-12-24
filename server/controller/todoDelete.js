const Todo = require('../models/todoModel');

const todoDelete = async (req,res) =>{
    const {id} = req.params;

   try {
     let deleteTodo = await Todo.findByIdAndDelete({_id : id});

     if(!deleteTodo){
        return res.status(404).json({
            success : false,
            message : "Todo Not Found",
        });
     };

     res.status(200).json({
        success : true,
        message : 'Deleted Todo',
     });
   } catch (error) {

    res.status(500).json({
        success : false,
        message : error.message,
    });
    
   };


};

module.exports = todoDelete;