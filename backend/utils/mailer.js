const crypto = require("crypto");
const nodemailer = require("nodemailer");

const sendMail = async (email,subj,content) => {

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
    
        await transporter.sendMail({
          to: email,
          subject: subj,
          html: content
        });
}
module.exports = sendMail