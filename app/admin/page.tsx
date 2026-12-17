import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AddItemForm } from "@/components/admin/AddItemForm";
import { BookUploader } from "@/components/admin/BookUploader";
import { DataTable, type Row } from "@/components/admin/DataTable";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { StockList } from "@/components/admin/StockList";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/admin-session";
import { isBookEncryptionReady, isCheckoutReady, isDemo, isMpesaTestMode } from "@/lib/config";
import { isEmailReady } from "@/lib/email";
import type { Order } from "@/lib/orders";
import type { AccessRecord } from "@/lib/reader";
import {
  getBooks,
  getFocusAreas,
  getFreeResources,
  getPrograms,
  getProducts,
  isReadable,
} from "@/lib/sanity/queries";
import type { ContactSubmission, LegacyDonation } from "@/lib/sanity/types";
import { PRODUCT_CATEGORIES } from "@/lib/site-config";
import { store } from "@/lib/store";
import { formatKes } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

const LIMIT = 1000;
const STATUS = { pending: "Waiting", paid: "Paid", failed: "Failed", review: "Needs review" };

const isReal = (doc: { _id: string }) => !doc._id.startsWith("fallback-");

function Panel({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-12 scroll-mt-20">
      <h2 className="mb-4 font-display text-2xl font-bold text-navy-950">{title}</h2>
      {children}
    </section>
  );
}

const card = "rounded-xl border border-gray-200 bg-white p-6";

export default async function AdminPage() {
  if (!verifyAdminSession((await cookies()).get(ADMIN_COOKIE_NAME)?.value)) redirect("/admin/login");

  const [orders, donations, access, inquiries, books, products, programs, areas, resources] =
    await Promise.all([
      store?.list<Order>("order", LIMIT) ?? [],
      store?.list<LegacyDonation>("donation", LIMIT) ?? [],
      store?.list<AccessRecord>("ebookAccess", LIMIT) ?? [],
      store?.list<ContactSubmission>("contactSubmission", LIMIT) ?? [],
      getBooks(),
      getProducts(),
      getPrograms(),
      getFocusAreas(),
      getFreeResources(),
    ]);

  const paid = orders.filter((order) => order.status === "paid");
  const toDeliver = paid.filter((order) => order.fulfilment === "new").length;
  const review = orders.filter((order) => order.status === "review").length;
  const readers = new Set(access.filter((a) => !a.revoked).map((a) => a.buyerEmail.toLowerCase()));
  // The first version could save the same payment twice; count each reference once.
  const oldPayments = new Map(donations.map((d) => [d.reference || d._id, d.amountKes ?? 0]));
  const total =
    paid.reduce((sum, order) => sum + order.totalKes, 0) +
    [...oldPayments.values()].reduce((sum, amount) => sum + amount, 0);

  const orderRows: Row[] = orders.map((order) => ({
    id: order.reference,
    date: order.paidAt ?? order.createdAt,
    name: order.name,
    contact: [order.email, order.phone].filter(Boolean).join("\n"),
    items:
      order.kind === "donation"
        ? "Donation"
        : order.lines
            .map((l) => [`${l.quantity} × ${l.title}`, l.size, l.colour].filter(Boolean).join(", "))
            .join("\n"),
    total: order.totalKes,
    status: STATUS[order.status],
    delivery: order.fulfilment === "new" ? "To deliver" : order.fulfilment === "delivered" ? "Delivered" : "",
    address: order.delivery
      ? [order.delivery.address, order.delivery.town, order.delivery.notes].filter(Boolean).join(", ")
      : "",
    note: order.failureReason ?? "",
    reference: [order.reference, order.receipt].filter(Boolean).join("\n"),
  }));

  const setup = [
    !store && "SANITY_API_TOKEN is missing, so orders and messages cannot be saved or shown.",
    !isCheckoutReady && "Checkout is off until M-Pesa (or Paystack), Sanity and the reader secret are all set.",
    isMpesaTestMode && "M-Pesa is in Safaricom's test mode, so buyers get books without you receiving money.",
    !isEmailReady && "RESEND_API_KEY is missing, so buyers will not receive emails.",
    !isBookEncryptionReady && "BOOK_ENCRYPTION_KEY is missing, so book PDFs cannot be uploaded.",
    isDemo && "Demo mode is on. Payments and emails are simulated.",
  ].filter((note): note is string => Boolean(note));

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-navy-950">Dashboard</h1>
        <div className="flex items-center gap-4">
          <a href="/studio" target="_blank" className="font-semibold text-navy-800 underline">
            Edit website text
          </a>
          <LogoutButton />
        </div>
      </header>

      <nav aria-label="Dashboard" className="sticky top-0 z-20 -mx-5 mt-5 flex gap-6 overflow-x-auto border-y border-gray-200 bg-[var(--background)] px-5 py-3 font-semibold text-navy-800">
        {["orders", "books", "products", "messages", "readers", "photos"].map((id) => (
          <a key={id} href={`#${id}`} className="capitalize hover:underline">
            {id}
          </a>
        ))}
      </nav>

      {setup.length > 0 && (
        <ul className="mt-6 space-y-1 rounded-xl border border-gold-500 bg-gold-500/15 p-5 text-navy-950">
          {setup.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Received", formatKes(total)],
          ["Orders to deliver", toDeliver],
          ["Payments to review", review],
          ["People with books", readers.size],
        ].map(([label, value]) => (
          <div key={label} className={card}>
            <dt className="text-gray-700">{label}</dt>
            <dd className="mt-1 font-display text-3xl font-bold text-navy-800">{value}</dd>
          </div>
        ))}
      </dl>

      <Panel id="orders" title="Orders and donations">
        <DataTable
          kind="orders"
          rows={orderRows}
          filename="orders.csv"
          empty="No orders yet."
          columns={[
            { key: "date", label: "Date", date: true },
            { key: "name", label: "Name" },
            { key: "items", label: "Items", wide: true },
            { key: "total", label: "Total", money: true },
            { key: "status", label: "Payment" },
            { key: "delivery", label: "Delivery" },
            { key: "address", label: "Address", wide: true },
            { key: "contact", label: "Contact", wide: true },
            { key: "reference", label: "Reference" },
            { key: "note", label: "Note" },
          ]}
        />
        {donations.length > 0 && (
          <details className="mt-6">
            <summary className="mb-3 font-semibold text-navy-800">
              Payments from the old website ({donations.length})
            </summary>
            <DataTable
              rows={donations.map((d) => ({
                id: d._id,
                date: d.paidAt,
                name: d.donorName || "Anonymous",
                email: d.donorEmail,
                amount: d.amountKes,
                type: d.kind === "book_purchase" ? `Book: ${d.bookTitle ?? ""}` : "Donation",
                reference: d.reference,
              }))}
              filename="old-payments.csv"
              empty=""
              columns={[
                { key: "date", label: "Date", date: true },
                { key: "name", label: "Name" },
                { key: "email", label: "Email" },
                { key: "amount", label: "Amount", money: true },
                { key: "type", label: "Type" },
                { key: "reference", label: "Reference" },
              ]}
            />
          </details>
        )}
      </Panel>

      {store && (
        <>
          <Panel id="books" title="Books">
            <div className={card}>
              {books.map((book) => (
                <BookUploader
                  key={book._id}
                  book={{
                    id: book._id,
                    title: book.title,
                    slug: book.slug,
                    pages: book.ebookPageCount ?? 0,
                    state: book.protectedAt ? "ready" : isReadable(book) ? "old" : "empty",
                  }}
                />
              ))}
              {books.length === 0 && <p className="text-gray-700">No books yet. Add the first one below.</p>}
            </div>
            <details className={`mt-4 ${card}`} open={books.length === 0}>
              <summary className="font-bold text-navy-800">Add a book</summary>
              <div className="mt-5">
                <AddItemForm kind="book" />
              </div>
            </details>
          </Panel>

          <Panel id="products" title="Shop products">
            {products.length > 0 && (
              <div className={card}>
                <StockList
                  items={products.map(({ _id, title, priceKes, inStock }) => ({
                    id: _id,
                    title,
                    priceKes,
                    inStock,
                  }))}
                />
              </div>
            )}
            <details className={`mt-4 ${card}`} open={products.length === 0}>
              <summary className="font-bold text-navy-800">Add a product</summary>
              <div className="mt-5">
                <AddItemForm kind="product" categories={PRODUCT_CATEGORIES} />
              </div>
            </details>
          </Panel>
        </>
      )}

      <Panel id="messages" title="Messages">
        <DataTable
          rows={inquiries.map((m) => ({
            id: m._id,
            date: m.submittedAt,
            name: m.name,
            contact: [m.email, m.phone].filter(Boolean).join("\n"),
            interest: m.interest,
            message: m.message,
          }))}
          filename="messages.csv"
          empty="No messages yet."
          columns={[
            { key: "date", label: "Date", date: true },
            { key: "name", label: "Name" },
            { key: "message", label: "Message", wide: true },
            { key: "interest", label: "Interested in" },
            { key: "contact", label: "Contact", wide: true },
          ]}
        />
      </Panel>

      <Panel id="readers" title="Book readers">
        <DataTable
          kind="readers"
          rows={access.map((a) => ({
            id: a._id,
            email: a.buyerEmail,
            book: a.bookTitle ?? books.find((b) => b._id === a.book?._ref)?.title ?? "",
            status: a.revoked ? "Blocked" : "Active",
            reference: a.reference,
            date: a.createdAt,
          }))}
          filename="readers.csv"
          empty="No one has bought a book yet."
          columns={[
            { key: "email", label: "Email" },
            { key: "book", label: "Book" },
            { key: "status", label: "Status" },
            { key: "date", label: "Since", date: true },
            { key: "reference", label: "Reference" },
          ]}
        />
      </Panel>

      {store && !isDemo && (
        <Panel id="photos" title="Website photos">
          <div className={card}>
            <PhotoUploader label="Add a homepage photo" hint="Joins the slideshow" url="/api/admin/site-media" field="heroImage" />
            <PhotoUploader label="Mission and vision" url="/api/admin/site-media" field="missionVisionPhoto" />
            <PhotoUploader label="Contact page" url="/api/admin/site-media" field="contactHeroPhoto" />
            {areas.filter(isReal).map((doc) => (
              <PhotoUploader key={doc._id} label={doc.title} hint="Focus area" url={`/api/admin/focus-areas/${doc._id}/photo`} field="photo" />
            ))}
            {programs.filter(isReal).map((doc) => (
              <PhotoUploader key={doc._id} label={doc.title} hint="Program" url={`/api/admin/programs/${doc._id}/photo`} field="photo" />
            ))}
            {resources.filter(isReal).map((doc) => (
              <PhotoUploader key={doc._id} label={doc.title} hint="Free resource" url={`/api/admin/free-resources/${doc._id}/photo`} field="photo" />
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
