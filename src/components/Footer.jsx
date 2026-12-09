import { Link } from "react-router-dom";
import "./Footer.css";
import { serviceCatalog } from "../data/services";
import ResponsiveImage from "./ResponsiveImage";

export default function Footer() {
    return (
        <footer className="footer" id="site-footer">
            <div className="footer-top">
                <div className="footer-brand">
                    <ResponsiveImage src="/Logo.PNG" sizes="40px" alt="NuraNova" className="footer-logo" />
                    <div className="footer-brand-text">
                        <span>NuraNova</span>
                        <small>SOLUTIONS</small>
                    </div>
                </div>
                <p className="footer-tagline">
                    Innovative software, creative media, and digital solutions designed to bring ideas to life.
                </p>
            </div>

            <div className="footer-grid">
                {/* Quick Links */}
                <nav className="footer-col footer-col-links" aria-label="Footer quick links">
                    <h4>Quick Links</h4>
                    <ul>
                        <li><a href="/#home">Home</a></li>
                        <li><a href="/#service-page">Services</a></li>
                        <li><Link to="/apps">Free Apps</Link></li>
                        <li><Link to="/apps/haara">HAARA v0.1.2</Link></li>
                        <li><a href="/#about">About Us</a></li>
                        <li><a href="/#contact">Contact</a></li>
                    </ul>
                </nav>

                {/* Services */}
                <nav className="footer-col footer-col-services" aria-label="Footer services">
                    <h4>Services</h4>
                    <ul>
                        {serviceCatalog.map((service) => <li key={service.slug}><a href={"/services/" + service.slug}>{service.title}</a></li>)}
                    </ul>
                </nav>

                {/* Contact */}
                <div className="footer-col footer-col-contact">
                    <h4>Contact</h4>
                    <ul>
                        <li><a href="mailto:nuranovasolutions@gmail.com">nuranovasolutions@gmail.com</a></li>
                        <li><a href="tel:+94763307535">+94 76 330 7535</a></li>
                        <li>Sri Lanka</li>
                    </ul>
                </div>
            </div>

            <div className="footer-bottom">
                <div className="footer-copyright">
                    © 2024 NuraNova Solutions. All rights reserved.
                </div>

                <div className="footer-legal">
                    Privacy Policy | Terms & Conditions
                </div>

                <nav className="footer-socials" aria-label="Social media">
                    <a className="social-icon" href="https://web.facebook.com/people/Nuranova-Solutions/61586231219135/" target="_blank" rel="noreferrer">Facebook</a>
                    <a className="social-icon" href="https://www.linkedin.com/in/nuranova-solutions-b791403b4/" target="_blank" rel="noreferrer">LinkedIn</a>
                    <a className="social-icon" href="https://wa.me/94763307535" target="_blank" rel="noreferrer">WhatsApp</a>
                </nav>
            </div>
        </footer>
    );
}
