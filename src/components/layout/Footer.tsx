import { Link } from "react-router-dom";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Link to="/" className="footer__logo">NOVARA</Link>
          <p className="footer__tag">
            Considered objects for everyday life. Single-brand store.
          </p>
          <span className="demo-badge">Demo data</span>
        </div>
        <div className="footer__cols">
          <div>
            <h4 className="footer__heading">Shop</h4>
            <ul>
              <li><Link to="/products">All products</Link></li>
              <li><Link to="/category/clothing">Clothing</Link></li>
              <li><Link to="/category/footwear">Footwear</Link></li>
              <li><Link to="/category/accessories">Accessories</Link></li>
              <li><Link to="/category/home-living">Home &amp; Living</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="footer__heading">Account</h4>
            <ul>
              <li><Link to="/login">Log in</Link></li>
              <li><Link to="/register">Create account</Link></li>
              <li><Link to="/account">My account</Link></li>
              <li><Link to="/account/orders">Order history</Link></li>
              <li><Link to="/wishlist">Wishlist</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="footer__heading">Support</h4>
            <ul>
              <li><Link to="/contact">Contact us</Link></li>
              <li><Link to="/shipping">Shipping</Link></li>
              <li><Link to="/returns">Returns</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/privacy">Privacy</Link></li>
              <li><Link to="/terms">Terms</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="container footer__bottom">
        <p>© {CURRENT_YEAR} NOVARA. Demo storefront. No real payments or fulfillment.</p>
      </div>
    </footer>
  );
}
