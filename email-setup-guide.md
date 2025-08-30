# EmailJS Setup Guide for SAMS

## Step 1: Create EmailJS Account
1. Go to [https://www.emailjs.com/](https://www.emailjs.com/)
2. Sign up for a free account
3. Verify your email address

## Step 2: Create Email Service
1. In EmailJS dashboard, go to "Email Services"
2. Click "Add New Service"
3. Choose your email provider (Gmail, Outlook, etc.)
4. Follow the setup instructions for your provider
5. Note down the **Service ID** (e.g., service_xxxxxxx)

## Step 3: Create Email Template
1. Go to "Email Templates" in dashboard
2. Click "Create New Template"
3. Use this template structure:

```
Subject: {{subject}}

Dear {{to_name}},

{{message}}

Best regards,
{{from_name}}
School Management System
```

4. Save the template and note the **Template ID** (e.g., template_xxxxxxx)

## Step 4: Get Public Key
1. Go to "Account" → "General"
2. Find your **Public Key** (starts with letters/numbers)

## Step 5: Configure in SAMS
1. Open the SAMS application
2. Go to "Mails" section
3. Fill in the Email Configuration:
   - **EmailJS Service ID**: Your service ID from step 2
   - **EmailJS Template ID**: Your template ID from step 3
   - **EmailJS Public Key**: Your public key from step 4
   - **Sender Email**: Your school's email address
4. Click "Save Configuration"
5. Click "Test Configuration" to verify setup

## Template Variables Available:
- `{{to_email}}` - Recipient email
- `{{to_name}}` - Recipient name
- `{{from_name}}` - Sender name (school email)
- `{{subject}}` - Email subject
- `{{message}}` - Email message content
- `{{reply_to}}` - Reply-to email address

## Free Plan Limits:
- 200 emails per month
- Rate limit: 1 email per second
- For higher volumes, upgrade to paid plan

## Troubleshooting:
- Ensure your email service is properly connected
- Check spam folder for test emails
- Verify template variables match exactly
- Make sure public key is correct (no extra spaces)

## Security Notes:
- Public key is safe to use in frontend code
- Never share your private key
- EmailJS handles authentication securely