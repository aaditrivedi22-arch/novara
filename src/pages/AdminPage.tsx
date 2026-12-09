import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorState } from "../components/ui/ErrorState";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

const SECTIONS = [
  "overview", "orders", "products", "categories", "variants", "inventory",
  "customers", "suppliers", "payments", "shipments", "coupons", "returns",
  "reviews", "content", "adminusers", "audit", "settings",
];

export function AdminPage() {
  const { user } = useAuth();
  const { section } = useParams();
  const active = section || "overview";

  if (!user || user.role !== "admin") {
    return (
      <div className="container">
        <div className="notfound">
          <h1>403</h1>
          <p>Admin access required.</p>
          <Link to="/" className="btn btn--primary">Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "var(--space-6)" }}>
      <aside>
        <h2 style={{ marginBottom: "var(--space-3)" }}>Admin</h2>
        <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {SECTIONS.map((s) => (
            <Link key={s} to={`/admin/${s}`} style={{ padding: "6px 8px", borderRadius: 6, background: active === s ? "var(--color-surface)" : "transparent" }}>
              {s}
            </Link>
          ))}
        </nav>
      </aside>
      <section>
        {active === "overview" ? <AdminOverview /> : <AdminTable resource={active} />}
      </section>
    </div>
  );
}

function AdminOverview() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/admin/overview`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (active) setData(d); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState message={error || "Failed"} />;
  return (
    <div>
      <h1 className="page-header__title">Overview</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12, marginTop: 12 }}>
        {[
          ["Gross sales", data.grossSales],
          ["Net sales", data.netSales],
          ["Orders", data.orderCount],
          ["AOV", data.averageOrderValue],
          ["Pending", data.pendingOrders],
          ["Delivered", data.deliveredOrders],
          ["Refunds", data.refundTotals],
        ].map(([label, value]) => (
          <div key={label} style={{ padding: 12, border: "1px solid var(--color-border)", borderRadius: 8 }}>
            <div style={{ fontSize: 12, color: "var(--color-muted)" }}>{label}</div>
            <div style={{ fontWeight: 700 }}>{typeof value === "number" ? value.toFixed(2) : value}</div>
          </div>
        ))}
      </div>
      <h3 style={{ marginTop: 16 }}>Best-selling products</h3>
      <ul>{(data.bestSellingProducts || []).map((p: any, i: number) => <li key={i}>{p.name} ({p.qty})</li>)}</ul>
      <h3 style={{ marginTop: 16 }}>Low-stock products</h3>
      <ul>{(data.lowStockProducts || []).map((p: any, i: number) => <li key={i}>{p.name}</li>)}</ul>
    </div>
  );
}

function AdminTable({ resource }: { resource: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [catSlug, setCatSlug] = useState("");
  const [catName, setCatName] = useState("");
  const [invId, setInvId] = useState("");
  const [invQty, setInvQty] = useState("");
  const [roleUserId, setRoleUserId] = useState("");
  const [roleValue, setRoleValue] = useState("admin");
  const [prodName, setProdName] = useState("");
  const [prodSlug, setProdSlug] = useState("");
  const [prodBrand, setProdBrand] = useState("");
  const [prodCategory, setProdCategory] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodUpdateId, setProdUpdateId] = useState("");
  const [prodUpdateName, setProdUpdateName] = useState("");
  const [prodUpdatePrice, setProdUpdatePrice] = useState("");
  const [prodDeleteId, setProdDeleteId] = useState("");
  const apiResource = resource === "audit" ? "audit" : resource;

  useEffect(() => {
    let active = true;
    setLoading(true);
    const url = new URL(`${API_BASE}/api/admin/${apiResource}`);
    if (q) url.searchParams.set("q", q);
    url.searchParams.set("page", String(page));
    fetch(url.toString(), { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (active) setRows(d.rows || []); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [resource, q, page, refreshKey]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;

  if (["content", "adminusers", "settings"].includes(resource)) {
    return <p style={{ color: "var(--color-muted)" }}>Section stored as configuration. No table data yet.</p>;
  }

  if (rows.length === 0) return <p style={{ color: "var(--color-muted)" }}>No records.</p>;

  const columns = Object.keys(rows[0]);
  return (
    <div>
      <h1 className="page-header__title">{resource}</h1>
      <input
        type="search"
        placeholder="Search…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ marginBottom: 8, padding: 6 }}
      />

      {resource === "categories" && (
        <form onSubmit={async (e) => { e.preventDefault(); await fetch(`${API_BASE}/api/admin/categories`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: catSlug, name: catName }) }); setCatSlug(""); setCatName(""); setRefreshKey((k) => k + 1); }} style={{ marginBottom: 8, display: "flex", gap: 8 }}>
          <input placeholder="slug" value={catSlug} onChange={(e) => setCatSlug(e.target.value)} required />
          <input placeholder="name" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <button className="btn btn--primary" type="submit">Add category</button>
        </form>
      )}

      {resource === "inventory" && (
        <form onSubmit={async (e) => { e.preventDefault(); await fetch(`${API_BASE}/api/admin/inventory`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: invId, quantity: Number(invQty), reservedQuantity: 0 }) }); setInvId(""); setInvQty(""); setRefreshKey((k) => k + 1); }} style={{ marginBottom: 8, display: "flex", gap: 8 }}>
          <input placeholder="inventory id" value={invId} onChange={(e) => setInvId(e.target.value)} required />
          <input placeholder="quantity" value={invQty} onChange={(e) => setInvQty(e.target.value)} required />
          <button className="btn btn--primary" type="submit">Update inventory</button>
        </form>
      )}

      {resource === "customers" && (
        <form onSubmit={async (e) => { e.preventDefault(); await fetch(`${API_BASE}/api/admin/users/${roleUserId}/role`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: roleValue }) }); setRoleUserId(""); setRefreshKey((k) => k + 1); }} style={{ marginBottom: 8, display: "flex", gap: 8 }}>
          <input placeholder="user id" value={roleUserId} onChange={(e) => setRoleUserId(e.target.value)} required />
          <select value={roleValue} onChange={(e) => setRoleValue(e.target.value)}>
            <option value="customer">customer</option>
            <option value="admin">admin</option>
          </select>
          <button className="btn btn--primary" type="submit">Update role</button>
        </form>
      )}

      {resource === "products" && (
        <>
          <form onSubmit={async (e) => { e.preventDefault(); await fetch(`${API_BASE}/api/admin/products`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: prodName, slug: prodSlug, brand: prodBrand, categoryId: prodCategory, price: Number(prodPrice), description: prodDesc, shortDescription: prodDesc }) }); setProdName(""); setProdSlug(""); setProdBrand(""); setProdCategory(""); setProdPrice(""); setProdDesc(""); setRefreshKey((k) => k + 1); }} style={{ marginBottom: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input placeholder="name" value={prodName} onChange={(e) => setProdName(e.target.value)} required />
            <input placeholder="slug" value={prodSlug} onChange={(e) => setProdSlug(e.target.value)} required />
            <input placeholder="brand" value={prodBrand} onChange={(e) => setProdBrand(e.target.value)} required />
            <input placeholder="categoryId" value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} required />
            <input placeholder="price" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} required />
            <input placeholder="description" value={prodDesc} onChange={(e) => setProdDesc(e.target.value)} />
            <button className="btn btn--primary" type="submit">Create product</button>
          </form>
          <form onSubmit={async (e) => { e.preventDefault(); await fetch(`${API_BASE}/api/admin/products/${prodUpdateId}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: prodUpdateName, price: Number(prodUpdatePrice) }) }); setProdUpdateId(""); setProdUpdateName(""); setProdUpdatePrice(""); setRefreshKey((k) => k + 1); }} style={{ marginBottom: 8, display: "flex", gap: 8 }}>
            <input placeholder="product id" value={prodUpdateId} onChange={(e) => setProdUpdateId(e.target.value)} required />
            <input placeholder="new name" value={prodUpdateName} onChange={(e) => setProdUpdateName(e.target.value)} />
            <input placeholder="new price" value={prodUpdatePrice} onChange={(e) => setProdUpdatePrice(e.target.value)} />
            <button className="btn btn--secondary" type="submit">Update product</button>
          </form>
          <form onSubmit={async (e) => { e.preventDefault(); await fetch(`${API_BASE}/api/admin/products/${prodDeleteId}`, { method: "DELETE", credentials: "include" }); setProdDeleteId(""); setRefreshKey((k) => k + 1); }} style={{ marginBottom: 8, display: "flex", gap: 8 }}>
            <input placeholder="product id to delete" value={prodDeleteId} onChange={(e) => setProdDeleteId(e.target.value)} required />
            <button className="btn btn--secondary" type="submit">Delete product</button>
          </form>
        </>
      )}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {columns.map((c) => <th key={c} style={{ textAlign: "left", borderBottom: "1px solid var(--color-border)", padding: 6 }}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {columns.map((c) => <td key={c} style={{ padding: 6, borderBottom: "1px solid var(--color-border)", fontSize: 12 }}>{String(row[c] ?? "")}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
        <button className="btn btn--secondary" onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
        <span>Page {page}</span>
        <button className="btn btn--secondary" onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>
    </div>
  );
}
