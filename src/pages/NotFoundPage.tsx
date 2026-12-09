import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="container">
      <div className="notfound">
        <h1>404</h1>
        <p>The page you are looking for does not exist.</p>
        <Link to="/" className="btn btn--primary">Back home</Link>
      </div>
    </div>
  );
}
