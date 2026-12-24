const Todo = require('../models/todoModel');

const todoDelete = async (req,res) =>{
    const {id} = req.params;

    let deleteTodo = await Todo.findByIdAndDelete({_id : id})


};

module.exports = todoDelete;