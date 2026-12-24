const Todo = require('../models/todoModel');


const allTodoGet = async (req,res)=>{
   try {
     const allTodo = await Todo.find({});

    res.status(200).json({
        success : true,
        message : "All Todo Get Successfully",
        data : allTodo,
    });
   } catch (error) {
     res.status(500).json({
        success : false,
        message : error.message
     })
   };
};

module.exports = allTodoGet;