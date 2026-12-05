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

    // Prepare email
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.subject = "Password Reset Request";

    sendSmtpEmail.htmlContent = `
            <html>
                <body>
                    <h2>Password Reset Request</h2>
                    <p>Hello,</p>
                    <p>
                        We received a request to reset your password.
                    </p>
                    <p>
                        This is a test email sent through the Brevo API.
                    </p>
                    <p>If you did not request this, please ignore this email.</p>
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

module.exports = {
  forgotPassword,
};
