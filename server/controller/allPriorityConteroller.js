const Todo = require('../models/todoModel');


const allPriority = async (req, res) => {

    let {priority} = req.params;

    let data = await Todo.find({priority : priority});

    res.status(200).json({
        success : true,
        data : data,
    })

};

module.exports = allPriority;