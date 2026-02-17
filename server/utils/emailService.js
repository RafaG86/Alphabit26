const nodemailer = require('nodemailer');

// Configure transporter using environment variables
// Falls back to a dummy logger if email config is missing
const createTransporter = () => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn('⚠️ EMAIL_USER or EMAIL_PASS not found. Emails will be logged to console.');
        return {
            sendMail: (options) => {
                console.log('📬 [EMAIL MOCK] Sending mail to:', options.to);
                console.log('Subject:', options.subject);
                console.log('Body:', options.text || '[HTML Content]');
                return Promise.resolve({ messageId: 'mock-id' });
            }
        };
    }

    return nodemailer.createTransport({
        service: 'gmail', // Or your preferred service
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

const transporter = createTransporter();

/**
 * Sends an HTML invoice to the client
 * @param {Object} order - The order data
 */
const sendInvoice = async (order) => {
    const { id, customer_name, email, product, total_price, created_at } = order;

    if (!email) {
        console.error('❌ Cannot send invoice: No customer email provided.');
        return;
    }

    const date = new Date(created_at).toLocaleDateString();

    const mailOptions = {
        from: `"AlphaBit Invoicing" <${process.env.EMAIL_USER || 'noreply@alphabit.com'}>`,
        to: email,
        subject: `Factura de tu pedido #${id} - AlphaBit`,
        text: `Hola ${customer_name},\n\nGracias por tu compra. Aquí tienes el detalle de tu factura:\n\nPedido #${id}\nProducto: ${product}\nTotal: $${total_price.toLocaleString()} COP\nFecha: ${date}\n\nGracias por confiar en AlphaBit.`,
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h1 style="color: #6c5ce7; margin: 0;">AlphaBit</h1>
                    <p style="color: #666; font-size: 0.9em;">Soluciones Digitales & Automatización</p>
                </div>
                
                <h2 style="border-bottom: 2px solid #6c5ce7; padding-bottom: 10px;">Factura del Pedido #${id}</h2>
                
                <p>Hola <strong>${customer_name}</strong>,</p>
                <p>Hemos recibido tu pago correctamente. Aquí están los detalles de tu servicio:</p>
                
                <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Producto:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${product}</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Monto Total:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee; font-size: 1.2em; color: #00b894;">$${total_price.toLocaleString()} COP</td>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Fecha:</strong></td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${date}</td>
                    </tr>
                </table>
                
                <div style="background: #f9f9f9; padding: 15px; border-radius: 5px; margin-top: 20px;">
                    <p style="margin: 0; font-size: 0.9em; color: #666;">
                        <strong>Próximos pasos:</strong> Accede a tu panel con tu usuario y contraseña para ver el progreso de tu proyecto.
                    </p>
                </div>
                
                <div style="text-align: center; margin-top: 30px; font-size: 0.8em; color: #999;">
                    <p>© ${new Date().getFullYear()} AlphaBit. Todos los derechos reservados.</p>
                </div>
            </div>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Invoice sent:', info.messageId);
        return info;
    } catch (error) {
        console.error('❌ Error sending invoice email:', error);
        throw error;
    }
};

module.exports = { sendInvoice };
