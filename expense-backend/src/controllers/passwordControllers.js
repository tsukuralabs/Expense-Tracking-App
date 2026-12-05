const { v4: uuidv4, v4 } = require("uuid");
const { User, ForgotPassword } = require("../models/associations");

const bcrypt = require('bcryptjs');

const SibApiV3Sdk = require("sib-api-v3-sdk");

// Configure Brevo
const defaultClient = SibApiV3Sdk.ApiClient.instance;

const apiKey = defaultClient.authentications["api-key"];
apiKey.apiKey = process.env.FORGET_PASSWORD_BREVO_API_KEY;

const apiInstance = new SibApiV3Sdk.TransactionalEmailsApi();

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    const user = await User.findOne({
      where: { email },
    });

    if (!user) {
      return res.status(404).json({
        message: "User with this email not exist",
      });
    }

    const resetId = v4();

    await ForgotPassword.create({
      id: resetId,
      userId: user.id,
      isactive: true,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    const FRONTEND_URL = process.env.FRONTEND_URL;

    const resetUrl = `${FRONTEND_URL}/resetpassword.html?id=${resetId}`;

    // Prepare email
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.subject = "Password Reset Request";

    sendSmtpEmail.htmlContent = `
            <html>
                <body>
                    <h2>Password Reset Request</h2>
                    <p>Hello ${user.name || "User"}</p>
                    <p>
                        We received a request to reset your password.
                    </p>
                    <p>
                        Click the link below to reset your password:
                    </p>
                    <a href="${resetUrl}"
                    style="
                        display: inline-block;
                        padding: 12px 20px;
                        background-color: #007bff;
                        color: white;
                        text-decoration: none;
                        border-radius: 5px;
                    ">
                    Reset Password
                    </a>
                    
                    <br />
                    <p>Regards,<br />Support Team</p>
                </body>
            </html>
        `;

    sendSmtpEmail.sender = {
      name: "Support Team",
      email: process.env.BREVO_SENDER_EMAIL,
    };

    sendSmtpEmail.to = [
      {
        email: email,
      },
    ];

    // Send email through Brevo
    const response = await apiInstance.sendTransacEmail(sendSmtpEmail);

    return res.status(200).json({
      success: true,
      message: "Password reset email sent successfully",
      data: {
        messageId: response.messageId,
      },
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send password reset email",
    });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: "Password is required",
      });
    }

    const resetLink = await ForgotPassword.findByPk(id);

    if (!resetLink || !resetLink.isactive) {
      return res.status(400).json({
        success: false,
        message: "Invalid or already used reset link",
      });
    }

    if (new Date() > new Date(resetLink.expiresAt)) {
      await resetLink.update({ isactive: false });

      return res.status(400).json({
        success: false,
        message: "Reset link has expired",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.update(
      { password: hashedPassword },
      {
        where: { id: resetLink.userId },
      }
    );

    await resetLink.update({ isactive: false });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });

  } catch (error) {
    console.error("Reset Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


module.exports = {
  forgotPassword,
  resetPassword,
};
