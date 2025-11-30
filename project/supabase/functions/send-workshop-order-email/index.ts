import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface EmailRequest {
  workshopEmail: string;
  adminEmail: string;
  orderNumber: string;
  operationNumber: string;
  workshopName: string;
  expectedReturn: string;
  itemsCount: number;
  pdfUrl?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const emailData: EmailRequest = await req.json();

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #ff8c00; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-top: none; }
    .detail { margin: 10px 0; padding: 10px; background: white; border-radius: 4px; }
    .label { font-weight: bold; color: #ff8c00; }
    .button { display: inline-block; background: #ff8c00; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>New Workshop Order</h1>
    </div>
    <div class="content">
      <p>A new workshop order has been created and assigned to <strong>${emailData.workshopName}</strong>.</p>
      
      <div class="detail">
        <span class="label">Order Number:</span> ${emailData.orderNumber}
      </div>
      
      <div class="detail">
        <span class="label">Operation Number:</span> ${emailData.operationNumber}
      </div>
      
      <div class="detail">
        <span class="label">Workshop:</span> ${emailData.workshopName}
      </div>
      
      <div class="detail">
        <span class="label">Items Count:</span> ${emailData.itemsCount}
      </div>
      
      <div class="detail">
        <span class="label">Expected Return Date:</span> ${emailData.expectedReturn}
      </div>
      
      ${emailData.pdfUrl ? `<a href="${emailData.pdfUrl}" class="button">Download Order Details (PDF)</a>` : ''}
      
      <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
        Please review the order details and confirm receipt.
      </p>
    </div>
    <div class="footer">
      <p>This is an automated notification from your Jewelry Management System.</p>
    </div>
  </div>
</body>
</html>
    `;

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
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

    const recipients = [emailData.workshopEmail];
    if (emailData.adminEmail && emailData.adminEmail !== emailData.workshopEmail) {
      recipients.push(emailData.adminEmail);
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Workshop Orders <orders@yourdomain.com>',
        to: recipients,
        subject: `New Workshop Order ${emailData.orderNumber} - ${emailData.workshopName}`,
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
        message: 'Email sent successfully',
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
    console.error('Error sending email:', error);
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
