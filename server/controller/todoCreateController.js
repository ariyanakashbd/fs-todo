const Todo = require('../models/todoModel');

const todoCreate = async (req,res) =>{
    let {task,description,priority,date,checklist,category,owner} = req.body;

    console.log(req.file.path);
    

    if(!task ){
        return res.status(400).json({
            success : false,
            message : 'Please Enter Task'

        });
    };

    let todo = new Todo({
        task : task,
        description : description,
        priority : priority,
        date : date,
        checklist : checklist,
        owner: owner,
        category : category,
        image : req.file.path
    })

    await todo.save();

    res.status(201).json({
        success : true,
        message : 'Todo Created',
    });

    
};
module.exports = todoCreate;