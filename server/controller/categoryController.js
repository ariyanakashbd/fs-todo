const Category = require('../models/categoryModel');


const createCategoryConterller = async (req,res) =>{
    let {catName,owner} = req.body;

    if(!catName){
        return res.status(400).json({
            success : false,
            message : 'Please Enater Your Categoty Name',
        });
    };

    let cat = new Category({
        catName : catName,
        owner : owner,
    });

    await cat.save();
     res.status(201).json({
        success :true,
        message : 'Category Created'
     });
};

module.exports = createCategoryConterller;