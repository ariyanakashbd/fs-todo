const Todo = require('../models/todoModel');

const updateTodo = async (req, res) => {

    const { id } = req.params;

    try {
        let updateData = {
            ...req.body,
        };

        if (req.file) {
            updateData.image = req.file.path;
        }

        const todoUpdate = await Todo.findByIdAndUpdate(
            id,
            updateData,
            {
                returnDocument: "after",
                runValidators: true,
            }
        );

        if (!todoUpdate) {
            return res.status(404).json({
                success: false,
                message: "Todo Not Found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Todo Updated Successfully",
            data: todoUpdate,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = updateTodo;