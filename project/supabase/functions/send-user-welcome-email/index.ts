import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface WelcomeEmailRequest {
  userEmail: string;
  userName: string;
  userRole: string;
  adminEmail: string;
  businessName?: string;
  temporaryPassword?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const emailData: WelcomeEmailRequest = await req.json();

    const roleDescriptions = {
      admin: "You have full access to all system features including user management, settings, and reports.",
      manager: "You can manage inventory, orders, and view reports. Contact an admin for additional access.",
      user: "You can view and manage assigned tasks. Contact your manager for additional permissions."
    };

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; font-weight: 300; }
    .logo { width: 60px; height: 60px; background: white; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; font-size: 30px; }
    .content { padding: 40px 30px; background: #f8f9fa; }
    .welcome-box { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px; }
    .welcome-box h2 { color: #667eea; margin-top: 0; font-size: 22px; }
    .detail-card { background: #f8f9fa; padding: 15px 20px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #667eea; }
    .label { font-weight: 600; color: #667eea; display: block; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 5px; }
    .value { font-size: 16px; color: #2d3748; }
    .button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 35px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600; box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3); }
    .button:hover { box-shadow: 0 6px 8px rgba(102, 126, 234, 0.4); }
    .info-box { background: #e6f2ff; border: 1px solid #b3d9ff; padding: 15px; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; padding: 30px; color: #718096; font-size: 13px; background: #ffffff; border-top: 1px solid #e2e8f0; }
    .footer a { color: #667eea; text-decoration: none; }
    .role-badge { display: inline-block; padding: 6px 16px; border-radius: 20px; font-size: 14px; font-weight: 600; margin: 10px 0; }
    .role-admin { background: #fee; color: #c53030; }
    .role-manager { background: #e6f2ff; color: #2b6cb0; }
    .role-user { background: #f0fff4; color: #276749; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">💎</div>
      <h1>Welcome to ${emailData.businessName || 'Jewelry Management System'}</h1>
    </div>

    <div class="content">
      <div class="welcome-box">
        <h2>Hello ${emailData.userName}! 👋</h2>
        <p style="font-size: 16px; line-height: 1.8; color: #4a5568;">
          Your account has been created successfully. You now have access to our Jewelry Management System.
        </p>

        <div class="detail-card">
          <span class="label">Your Email</span>
          <span class="value">${emailData.userEmail}</span>
        </div>

        <div class="detail-card">
          <span class="label">Your Role</span>
          <span class="value">
            <span class="role-badge role-${emailData.userRole}">${emailData.userRole.toUpperCase()}</span>
          </span>
        </div>

        ${emailData.temporaryPassword ? `
        <div class="info-box">
          <strong>⚠️ Temporary Password:</strong><br/>
          <code style="background: white; padding: 8px 12px; border-radius: 4px; display: inline-block; margin-top: 8px; font-size: 16px; font-family: monospace;">${emailData.temporaryPassword}</code>
          <p style="margin: 10px 0 0 0; font-size: 13px;">
            Please change your password after your first login for security.
          </p>
        </div>
        ` : ''}

        <div style="margin: 25px 0; padding: 20px; background: #f7fafc; border-radius: 6px;">
          <p style="margin: 0 0 10px 0; font-weight: 600; color: #2d3748;">Your Access Level:</p>
          <p style="margin: 0; color: #4a5568; font-size: 14px; line-height: 1.6;">
            ${roleDescriptions[emailData.userRole as keyof typeof roleDescriptions]}
          </p>
        </div>
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <p style="font-size: 15px; color: #4a5568; margin-bottom: 15px;">Get started by logging into your account</p>
        <a href="${Deno.env.get('APP_URL') || 'https://yourdomain.com'}" class="button">
          Login to Dashboard
        </a>
      </div>

      <div class="info-box" style="background: #fff5f5; border-color: #feb2b2;">
        <p style="margin: 0; font-size: 14px; color: #742a2a;">
          <strong>🔒 Security Note:</strong> If you didn't expect this email or believe this is a mistake, please contact your administrator immediately at <a href="mailto:${emailData.adminEmail}" style="color: #c53030;">${emailData.adminEmail}</a>
        </p>
      </div>
    </div>

    <div class="footer">
      <p style="margin: 0 0 10px 0;">
        <strong>${emailData.businessName || 'Jewelry Management System'}</strong>
      </p>
      <p style="margin: 5px 0;">
        Need help? Contact your administrator at <a href="mailto:${emailData.adminEmail}">${emailData.adminEmail}</a>
      </p>
      <p style="margin: 15px 0 5px 0; font-size: 12px; color: #a0aec0;">
        This is an automated message. Please do not reply to this email.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    let resendApiKey = Deno.env.get('RESEND_API_KEY');
    let fromEmail = emailData.adminEmail || 'admin@deseojewelry.com';

    if (!resendApiKey) {
      try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (supabaseUrl && supabaseServiceKey) {
          const settingsResponse = await fetch(`${supabaseUrl}/rest/v1/business_settings?select=resend_api_key,admin_contact_email`, {
            headers: {
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`,
            },
          });

          if (settingsResponse.ok) {
            const settings = await settingsResponse.json();
            if (settings && settings.length > 0 && settings[0].resend_api_key) {
              resendApiKey = settings[0].resend_api_key;
              if (settings[0].admin_contact_email) {
                fromEmail = settings[0].admin_contact_email;
              }
              console.log('✅ Resend API key loaded from database');
            }
          }
        }
      } catch (error) {
        console.error('Error fetching settings from database:', error);
      }
    }

    if (!resendApiKey) {
      console.log('Note: RESEND_API_KEY not configured. Email notification skipped.');
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Email sending skipped (API key not configured)',
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${emailData.businessName || 'Jewelry System'} <${fromEmail}>`,
        to: [emailData.userEmail],
        cc: emailData.adminEmail !== emailData.userEmail ? [emailData.adminEmail] : undefined,
        subject: `Welcome to ${emailData.businessName || 'Jewelry Management System'} - Account Created`,
        html: emailHtml,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(`Resend API error: ${JSON.stringify(result)}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        emailId: result.id,
        message: 'Welcome email sent successfully',
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});