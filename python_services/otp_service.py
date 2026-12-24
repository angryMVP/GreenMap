#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Dịch vụ gửi OTP qua email cho GreenMap
Sử dụng SMTP để gửi mã OTP với HTML template đẹp mắt
"""

import argparse
import json
import os
import random
import smtplib
import string
import sys
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime

# Fix encoding cho Windows console
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Tải biến môi trường từ .env nếu có
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass


def generate_otp(length=6):
    """
    Sinh mã OTP ngẫu nhiên gồm các chữ số
    
    Args:
        length (int): Độ dài mã OTP (4-10 ký tự)
    
    Returns:
        str: Mã OTP
    """
    length = max(4, min(length, 10))
    return ''.join(random.choices(string.digits, k=length))


def build_html_email(code, ttl_minutes, recipient_email):
    """
    Tạo nội dung email HTML đẹp mắt cho OTP
    
    Args:
        code (str): Mã OTP
        ttl_minutes (int): Thời gian hiệu lực (phút)
        recipient_email (str): Email người nhận
    
    Returns:
        str: Nội dung HTML
    """
    html_template = f"""
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mã xác thực OTP - GreenMap</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f7fa; padding: 20px 0;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden;">
                    <!-- Header -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600;">
                                🌿 GreenMap
                            </h1>
                            <p style="color: #ffffff; margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">
                                Xác thực tài khoản của bạn
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Body -->
                    <tr>
                        <td style="padding: 40px 30px;">
                            <h2 style="color: #333333; margin: 0 0 20px 0; font-size: 24px;">
                                Xin chào! 👋
                            </h2>
                            <p style="color: #666666; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                                Bạn đã yêu cầu mã xác thực OTP để đăng ký tài khoản GreenMap. 
                                Vui lòng sử dụng mã dưới đây để hoàn tất quá trình đăng ký:
                            </p>
                            
                            <!-- OTP Code Box -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                                <tr>
                                    <td align="center" style="background-color: #f8f9fa; border-radius: 8px; padding: 30px;">
                                        <p style="color: #999999; font-size: 14px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 1px;">
                                            Mã xác thực của bạn
                                        </p>
                                        <div style="font-size: 42px; font-weight: 700; color: #667eea; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                                            {code}
                                        </div>
                                        <p style="color: #999999; font-size: 13px; margin: 15px 0 0 0;">
                                            ⏱️ Mã có hiệu lực trong <strong>{ttl_minutes} phút</strong>
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Warning Box -->
                            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; border-radius: 4px; margin: 20px 0;">
                                <p style="color: #856404; font-size: 14px; margin: 0; line-height: 1.5;">
                                    ⚠️ <strong>Lưu ý bảo mật:</strong> Không chia sẻ mã này với bất kỳ ai. 
                                    GreenMap sẽ không bao giờ yêu cầu mã OTP qua điện thoại hoặc email.
                                </p>
                            </div>
                            
                            <p style="color: #666666; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                                Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này. 
                                Có thể ai đó đã nhập nhầm địa chỉ email của bạn.
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef;">
                            <p style="color: #999999; font-size: 13px; margin: 0 0 10px 0;">
                                Email này được gửi tới <strong>{recipient_email}</strong>
                            </p>
                            <p style="color: #999999; font-size: 13px; margin: 0;">
                                © {datetime.now().year} GreenMap. All rights reserved.
                            </p>
                            <p style="color: #cccccc; font-size: 12px; margin: 15px 0 0 0;">
                                🌍 Cùng nhau bảo vệ môi trường xanh
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""
    return html_template


def build_plain_text_email(code, ttl_minutes):
    """
    Tạo nội dung email dạng text thuần (fallback)
    
    Args:
        code (str): Mã OTP
        ttl_minutes (int): Thời gian hiệu lực (phút)
    
    Returns:
        str: Nội dung text
    """
    return f"""
Xin chào!

Bạn đã yêu cầu mã xác thực OTP để đăng ký tài khoản GreenMap.

Mã xác thực của bạn là: {code}

Mã có hiệu lực trong {ttl_minutes} phút.

⚠️ LƯU Ý BẢO MẬT:
- Không chia sẻ mã này với bất kỳ ai
- GreenMap sẽ không bao giờ yêu cầu mã OTP qua điện thoại

Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email này.

Trân trọng,
GreenMap Team
🌿 Cùng nhau bảo vệ môi trường xanh
"""


def send_otp_email(recipient, code, ttl_seconds):
    """
    Gửi email OTP qua SMTP
    
    Args:
        recipient (str): Email người nhận
        code (str): Mã OTP
        ttl_seconds (int): Thời gian hiệu lực (giây)
    
    Raises:
        ValueError: Nếu thiếu cấu hình SMTP
        Exception: Nếu gửi email thất bại
    """
    # Đọc cấu hình từ biến môi trường
    smtp_host = os.getenv('SMTP_HOST')
    smtp_port = int(os.getenv('SMTP_PORT', '587'))
    smtp_user = os.getenv('SMTP_USER')
    smtp_password = os.getenv('SMTP_PASS')
    sender_email = os.getenv('OTP_SENDER_EMAIL', smtp_user)
    sender_name = os.getenv('OTP_SENDER_NAME', 'GreenMap')
    use_tls = os.getenv('SMTP_USE_TLS', 'true').lower() == 'true'
    
    # Kiểm tra cấu hình
    if not all([smtp_host, smtp_user, smtp_password]):
        raise ValueError(
            'Thiếu cấu hình SMTP. Vui lòng thiết lập các biến môi trường: '
            'SMTP_HOST, SMTP_USER, SMTP_PASS'
        )
    
    # Tạo email message
    message = MIMEMultipart('alternative')
    message['Subject'] = os.getenv('OTP_EMAIL_SUBJECT', 'Mã xác thực OTP - GreenMap')
    message['From'] = f'{sender_name} <{sender_email}>'
    message['To'] = recipient
    message['X-Priority'] = '1'  # High priority
    
    # Tính thời gian hiệu lực (phút)
    ttl_minutes = max(1, round(ttl_seconds / 60))
    
    # Tạo nội dung email
    text_content = build_plain_text_email(code, ttl_minutes)
    html_content = build_html_email(code, ttl_minutes, recipient)
    
    # Attach cả text và HTML
    part1 = MIMEText(text_content, 'plain', 'utf-8')
    part2 = MIMEText(html_content, 'html', 'utf-8')
    message.attach(part1)
    message.attach(part2)
    
    # Gửi email
    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=30) as server:
            server.set_debuglevel(0)  # Tắt debug output
            
            if use_tls:
                server.starttls()
            
            server.login(smtp_user, smtp_password)
            server.send_message(message)
            
    except smtplib.SMTPAuthenticationError as e:
        # Phát hiện loại email provider để đưa ra hướng dẫn cụ thể
        error_msg = 'Xác thực SMTP thất bại. '
        
        if 'gmail.com' in smtp_user.lower() or 'smtp.gmail.com' in smtp_host.lower():
            error_msg += (
                'Với Gmail, bạn cần sử dụng App Password thay vì mật khẩu thường. '
                'Cách tạo App Password: '
                '1. Vào https://myaccount.google.com/apppasswords '
                '2. Tạo App Password mới '
                '3. Dùng mật khẩu 16 ký tự đó làm SMTP_PASS trong file .env. '
                'Lưu ý: Nếu tài khoản Gmail chưa bật 2-Step Verification, bạn cần bật trước.'
            )
        elif 'outlook.com' in smtp_user.lower() or 'hotmail.com' in smtp_user.lower() or 'live.com' in smtp_user.lower():
            error_msg += (
                'Với Outlook/Hotmail, bạn có thể cần App Password nếu đã bật 2FA. '
                'Hoặc kiểm tra lại SMTP_USER và SMTP_PASS trong file .env.'
            )
        elif 'yahoo.com' in smtp_user.lower():
            error_msg += (
                'Với Yahoo, bạn cần tạo App Password. '
                'Vào https://login.yahoo.com/account/security và tạo App Password.'
            )
        else:
            error_msg += (
                'Vui lòng kiểm tra lại SMTP_USER và SMTP_PASS trong file .env. '
                'Đảm bảo username và password đúng. '
                'Nếu email provider yêu cầu App Password (khi có 2FA), hãy sử dụng App Password thay vì mật khẩu thường.'
            )
        
        raise Exception(error_msg)
    except smtplib.SMTPException as e:
        raise Exception(f'Lỗi SMTP: {str(e)}')
    except Exception as e:
        raise Exception(f'Không thể gửi email: {str(e)}')


def main():
    """Hàm main - xử lý command line arguments và gửi OTP"""
    # Fix encoding cho argparse trên Windows
    if sys.platform == 'win32':
        try:
            import locale
            locale.setlocale(locale.LC_ALL, 'C')
        except:
            pass
    
    parser = argparse.ArgumentParser(
        description='Send OTP code via email for GreenMap',
        formatter_class=argparse.RawDescriptionHelpFormatter
    )
    
    parser.add_argument(
        '--email',
        required=True,
        help='Recipient email address'
    )
    
    parser.add_argument(
        '--code-length',
        type=int,
        default=int(os.getenv('OTP_CODE_LENGTH', '6')),
        help='OTP code length (4-10 characters, default: 6)'
    )
    
    parser.add_argument(
        '--code',
        help='Optional: Provide custom OTP code (for testing)'
    )
    
    parser.add_argument(
        '--ttl',
        type=int,
        default=int(os.getenv('OTP_CODE_TTL', '300')),
        help='OTP expiration time in seconds (default: 300)'
    )
    
    parser.add_argument(
        '--console',
        action='store_true',
        help='Console mode: Print OTP to console instead of sending email (for development)'
    )
    
    args = parser.parse_args()
    
    # Sinh hoặc sử dụng mã OTP
    otp_code = args.code.strip() if args.code else generate_otp(args.code_length)
    
    try:
        # Chế độ console (mock) - chỉ log ra console, không gửi email
        if args.console:
            ttl_minutes = max(1, round(args.ttl / 60))
            print('\n' + '=' * 60, file=sys.stderr)
            print('📧 [CONSOLE MODE] Python OTP Service', file=sys.stderr)
            print('=' * 60, file=sys.stderr)
            print(f'📬 Email người nhận: {args.email}', file=sys.stderr)
            print(f'🔐 Mã OTP: {otp_code}', file=sys.stderr)
            print(f'⏰ Thời gian hiệu lực: {args.ttl} giây ({ttl_minutes} phút)', file=sys.stderr)
            print(f'📅 Hết hạn lúc: {datetime.fromtimestamp(datetime.now().timestamp() + args.ttl).strftime("%Y-%m-%d %H:%M:%S")}', file=sys.stderr)
            print('=' * 60, file=sys.stderr)
            print('💡 LƯU Ý: Đây là chế độ CONSOLE (development).', file=sys.stderr)
            print('   OTP không được gửi qua email thật.', file=sys.stderr)
            print('   Để gửi email thật, cấu hình SMTP trong file .env', file=sys.stderr)
            print('   Xem hướng dẫn: HUONG_DAN_KHAC_PHUC_LOI_SMTP.md', file=sys.stderr)
            print('=' * 60 + '\n', file=sys.stderr)
        else:
            # Gửi email thật
            send_otp_email(args.email, otp_code, args.ttl)
        
        # Trả về kết quả thành công (JSON)
        result = {
            'status': 'success',
            'code': otp_code,
            'expires_in': args.ttl,
            'email': args.email,
            'timestamp': datetime.now().isoformat()
        }
        print(json.dumps(result, ensure_ascii=False))
        sys.exit(0)
        
    except Exception as e:
        # Trả về lỗi (JSON)
        error_result = {
            'status': 'error',
            'error': str(e),
            'email': args.email,
            'timestamp': datetime.now().isoformat()
        }
        print(json.dumps(error_result, ensure_ascii=False))
        sys.exit(1)


if __name__ == '__main__':
    main()
