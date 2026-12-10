const jwt = require('jsonwebtoken');

const adminMidllware = async (req,res,next) =>{
    const token = req.headers.authorization;
    if(!token){
        return res.status(400).json({
            success : false,
            message : 'Invalid Token',
        });
    };
    
    const decoded = await jwt.verify(token,process.env.JWT_SECRET);
    

    if(decoded.role !== "admin"){
        return res.status(400).json({
            success : false,
            message : 'You Are Not Authorized'
        });
    }else{
        next();
    };

};

module.exports = adminMidllware;