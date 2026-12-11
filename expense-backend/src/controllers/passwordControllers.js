const { v4 } = require("uuid");
const sequelize = require("../config/db");
const { User, ForgotPassword } = require("../models/associations");

const bcrypt = require('bcryptjs');

const SibApiV3Sdk = require("sib-api-v3-sdk");

// Configure Brevo
const defaultClient = SibApiV3Sdk.ApiClient.instance;

const apiKey = defaultClient.authentications["api-key"];
apiKey.apiKey = process.env.FORGET_PASSWORD_BREVO_API_KEY;

const apiInstance = new SibApiV3Sdk.TransactionalEmailsApi();

const forgotPassword = async (req, res) => {
  let t;
  try {
    const { email } = req.body || {};

    // Validate email before starting a transaction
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

    t = await sequelize.transaction();

    const user = await User.findOne({
      where: { email },
      transaction: t,
      lock: t.LOCK.SHARE,
    });

    if (!user) {
      await t.rollback();
      return res.status(404).json({
        message: "User with this email not exist",
      });
    }

    const resetId = v4();

    await ForgotPassword.create(
      {
        id: resetId,
        userId: user.id,
        isactive: true,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
      { transaction: t },
    );

    const FRONTEND_URL = String(process.env.FRONTEND_URL || "").replace(/\/+$/, "");

    const resetUrl = `${FRONTEND_URL}/?id=${resetId}`;

    // Prepare email
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.subject = "Password Reset Request";

    sendSmtpEmail.htmlContent = `
            <html>
                <body>
                    <h2>Password Reset Request</h2>
                    <p>Hello ${user.username || user.name || "User"}</p>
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

    // Send email through Brevo; if this fails, the ForgotPassword row is rolled back
    const response = await apiInstance.sendTransacEmail(sendSmtpEmail);

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Password reset email sent successfully",
      data: {
        messageId: response.messageId,
      },
    });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

    console.error("Forgot Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send password reset email",
    });
  }
};

const resetPassword = async (req, res) => {
  let t;
  try {
    const { id } = req.params;
    const { password } = req.body || {};

    if (!password) {
      return res.status(400).json({
        success: false,
        message: "Password is required",
      });
    }

    // Hash password before acquiring row locks
    const hashedPassword = await bcrypt.hash(password, 10);

    t = await sequelize.transaction();

    // Lock the reset link row so concurrent requests cannot reuse a single-use token
    const resetLink = await ForgotPassword.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!resetLink || !resetLink.isactive) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid or already used reset link",
      });
    }

    if (new Date() > new Date(resetLink.expiresAt)) {
      await resetLink.update({ isactive: false }, { transaction: t });
      await t.commit();

      return res.status(400).json({
        success: false,
        message: "Reset link has expired",
      });
    }

    const user = await User.findByPk(resetLink.userId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!user) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await user.update({ password: hashedPassword }, { transaction: t });
    await resetLink.update({ isactive: false }, { transaction: t });

    await t.commit();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });

  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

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
