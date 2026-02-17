import { Link } from 'react-router-dom'

export default function Footer() {
    return (
        <footer className="footer">
            <div className="footer-brand">
                <span className="gradient-text">Alpha</span>Bit
            </div>
            <p className="footer-text">
                Automatización inteligente para tu negocio &copy; {new Date().getFullYear()}
            </p>
            <ul className="footer-links">
                <li><a href="#servicios">Servicios</a></li>
                <li><a href="#pedidos">Pedidos</a></li>
                <li><a href="#contacto">Contacto</a></li>
                <li><a href="mailto:rafa.gzfr@gmail.com">rafa.gzfr@gmail.com</a></li>
                <li><Link to="/dashboard">Dashboard</Link></li>
            </ul>
        </footer>
    )
}
