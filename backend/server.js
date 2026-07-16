import express from 'express';
import cors from 'cors';
import sgMail from '@sendgrid/mail';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());
app.use(express.static('public'));

app.post('/send-code', async (req, res) => {
  try {
    const { to_email, code } = req.body;

    if (!to_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to_email)) {
      return res.status(400).json({ error: 'الإيميل غير صالح' });
    }

    if (!code || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'الكود غير صالح' });
    }

    const msg = {
      to: to_email,
      from: {
        email: process.env.SENDGRID_SENDER_EMAIL,
        name: process.env.SENDGRID_SENDER_NAME || 'AtomicAds Pepe',
      },
      subject: 'كود التحقق الخاص بك',
      text: `كود التحقق الخاص بك هو: ${code}\nالكود صالح لمدة 5 دقايق.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #111;">كود التحقق الخاص بك</h2>
          <p style="font-size: 16px; color: #333;">استخدم الكود ده لإتمام عملية التحقق:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; background: #f4f4f4; padding: 16px; text-align: center; border-radius: 8px; margin: 16px 0;">
            ${code}
          </div>
          <p style="font-size: 14px; color: #777;">الكود صالح لمدة 5 دقايق. لو مطلبتش الكود ده، تجاهل الرسالة.</p>
        </div>
      `,
    };

    await sgMail.send(msg);

    res.json({ success: true, message: 'تم إرسال الكود بنجاح' });
  } catch (err) {
    console.error('SendGrid error:', err.response?.body || err.message);
    res.status(500).json({ error: 'فشل إرسال الكود، حاول تاني' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`✅ السيرفر شغال على http://localhost:${PORT}`);
});
