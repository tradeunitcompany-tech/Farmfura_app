export const ADMIN_OTP_SESSION_KEY = 'admin';

export function shouldExposeAdminOtp() {
  if (process.env.ADMIN_OTP_HIDE_IN_RESPONSE === 'true') return false;
  return process.env.ADMIN_OTP_IN_RESPONSE === 'true' || process.env.NODE_ENV !== 'production';
}

export function adminSendOtpResponse(otp) {
  if (shouldExposeAdminOtp()) {
    return {
      adminLogin: true,
      otp,
      message: `Your admin OTP is ${otp}. Enter it below to open the admin panel.`,
    };
  }
  return {
    adminLogin: true,
    message: 'A 6-digit admin OTP was generated. Check the backend console.',
  };
}
