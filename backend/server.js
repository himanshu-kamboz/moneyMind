import express from "express";
import cors from "cors"
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const port = process.env.PORT || 3000;

app.get("/api/status",(req,res) => {
    res.status(200).json({
        success : true,
        message : 'api is working',
        version : "1.00.00"
    })
});

app.listen(port , () =>{
    console.log(`server is running on port ${port}`);
})