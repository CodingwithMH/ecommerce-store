let {Client} = require("pg")

const con = new Client({
    host: "localhost",
    password: "123",
    port: "5432",
    user: "postgres",
    database: "ecommerce"
});
const connectToDb = async () =>{
    try{
        await con.connect().then(()=>{console.log("Connected to Db")});
    } catch (err) {
        console.log('Error in Database connection:', err)
    }
}

module.exports = {con, connectToDb}