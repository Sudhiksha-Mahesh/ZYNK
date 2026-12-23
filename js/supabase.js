// js/supabase.js – Lightweight Supabase PostgREST Client & Sync Layer
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('your-project-id') &&
    !SUPABASE_ANON_KEY.includes('your-anon-public-key')
  );
}

function getHeaders(extra = {}) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

async function sbSelect(table, query = 'select=*') {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    method: 'GET',
    headers: getHeaders()
  });
  if (!res.ok) {
    throw new Error(`Supabase SELECT ${table} failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function sbUpsert(table, rows, onConflict = 'id') {
  if (!isSupabaseConfigured()) return null;
  const payload = Array.isArray(rows) ? rows : [rows];
  if (payload.length === 0) return [];
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`, {
    method: 'POST',
    headers: getHeaders({
      Prefer: 'resolution=merge-duplicates,return=representation'
    }),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error(`Supabase UPSERT ${table} failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function sbDelete(table, column, value) {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${encodeURIComponent(column)}=eq.${encodeURIComponent(value)}`, {
    method: 'DELETE',
    headers: getHeaders()
  });
  if (!res.ok) {
    throw new Error(`Supabase DELETE ${table} failed (${res.status}): ${await res.text()}`);
  }
  return true;
}

// ============================================================================
// Field Mappers (App CamelCase <-> PostgreSQL SnakeCase)
// ============================================================================

function toDbCustomer(c) {
  return {
    id: Number(c.id),
    name: c.name || '',
    name_ta: c.name_ta || '',
    phone: c.phone || '',
    email: c.email || '',
    address: c.address || '',
    address_ta: c.address_ta || '',
    notes: c.notes || '',
    notes_ta: c.notes_ta || '',
    status: c.status || 'active',
    created_date: c.createdDate || new Date().toISOString().split('T')[0]
  };
}

function fromDbCustomer(r) {
  return {
    id: r.id,
    name: r.name,
    name_ta: r.name_ta || '',
    phone: r.phone || '',
    email: r.email || '',
    address: r.address || '',
    address_ta: r.address_ta || '',
    notes: r.notes || '',
    notes_ta: r.notes_ta || '',
    status: r.status || 'active',
    createdDate: r.created_date || ''
  };
}

function toDbProduct(p) {
  return {
    id: Number(p.id),
    name: p.name || '',
    name_ta: p.name_ta || '',
    category: p.category || 'General',
    category_ta: p.category_ta || '',
    priority: p.priority !== undefined ? Number(p.priority) : 1,
    unit: p.unit || 'Piece',
    unit_ta: p.unit_ta || '',
    price: Number(p.price) || 0,
    description: p.description || '',
    description_ta: p.description_ta || '',
    status: p.status || 'active',
    created_date: p.createdDate || new Date().toISOString().split('T')[0]
  };
}

function fromDbProduct(r) {
  return {
    id: r.id,
    name: r.name,
    name_ta: r.name_ta || '',
    category: r.category,
    category_ta: r.category_ta || '',
    priority: r.priority ?? 1,
    unit: r.unit || 'Piece',
    unit_ta: r.unit_ta || '',
    price: Number(r.price) || 0,
    description: r.description || '',
    description_ta: r.description_ta || '',
    status: r.status || 'active',
    createdDate: r.created_date || ''
  };
}

function toDbOrder(o) {
  return {
    id: String(o.id),
    customer: o.customer || '',
    customer_ta: o.customer_ta || '',
    phone: o.phone || '',
    address: o.address || '',
    address_ta: o.address_ta || '',
    order_date: o.date || new Date().toISOString().split('T')[0],
    delivery_datetime: o.deliveryDateTime ? o.deliveryDateTime : null,
    items: o.items || [],
    amount: Number(o.amount) || 0,
    advance_paid: Number(o.advancePaid) || 0,
    remaining_balance: Number(o.remainingBalance) || 0,
    status: o.status || 'Pending',
    notes: o.notes || '',
    notes_ta: o.notes_ta || '',
    language: o.language || 'en',
    has_bill: Boolean(o.hasBill),
    bill_id: o.billId || null,
    created_by: o.createdBy || 'Staff',
    created_date: o.createdDate || o.date || new Date().toISOString().split('T')[0]
  };
}

function fromDbOrder(r) {
  return {
    id: r.id,
    customer: r.customer,
    customer_ta: r.customer_ta || '',
    phone: r.phone || '',
    address: r.address || '',
    address_ta: r.address_ta || '',
    date: r.order_date || '',
    deliveryDateTime: r.delivery_datetime || '',
    items: Array.isArray(r.items) ? r.items : [],
    amount: Number(r.amount) || 0,
    advancePaid: Number(r.advance_paid) || 0,
    remainingBalance: Number(r.remaining_balance) || 0,
    status: r.status || 'Pending',
    notes: r.notes || '',
    notes_ta: r.notes_ta || '',
    language: r.language || 'en',
    hasBill: Boolean(r.has_bill),
    billId: r.bill_id || null,
    createdBy: r.created_by || 'Staff',
    createdDate: r.created_date || r.order_date || '',
    lastUpdated: r.last_updated || ''
  };
}

function toDbBill(b) {
  return {
    id: String(b.id),
    order_id: b.orderId || null,
    customer: b.customer || '',
    customer_ta: b.customer_ta || '',
    phone: b.phone || '',
    address: b.address || '',
    address_ta: b.address_ta || '',
    bill_date: b.date || new Date().toISOString().split('T')[0],
    items: b.items || [],
    amount: Number(b.amount) || 0,
    paid_amount: Number(b.paidAmount) || 0,
    balance: Number(b.balance) || 0,
    status: b.status || 'Unpaid',
    notes: b.notes || '',
    notes_ta: b.notes_ta || '',
    language: b.language || 'en',
    payments: b.payments || [],
    snapshot_org: b.snapshotOrg || null,
    snapshot_bill_cfg: b.snapshotBillCfg || null,
    full_payment_timestamp: b.fullPaymentTimestamp || null,
    created_by: b.createdBy || 'Admin'
  };
}

function fromDbBill(r) {
  return {
    id: r.id,
    orderId: r.order_id || null,
    customer: r.customer,
    customer_ta: r.customer_ta || '',
    phone: r.phone || '',
    address: r.address || '',
    address_ta: r.address_ta || '',
    date: r.bill_date || '',
    items: Array.isArray(r.items) ? r.items : [],
    amount: Number(r.amount) || 0,
    paidAmount: Number(r.paid_amount) || 0,
    balance: Number(r.balance) || 0,
    status: r.status || 'Unpaid',
    notes: r.notes || '',
    notes_ta: r.notes_ta || '',
    language: r.language || 'en',
    payments: Array.isArray(r.payments) ? r.payments : [],
    snapshotOrg: r.snapshot_org || null,
    snapshotBillCfg: r.snapshot_bill_cfg || null,
    fullPaymentTimestamp: r.full_payment_timestamp || null,
    createdBy: r.created_by || 'Admin',
    lastUpdated: r.last_updated || ''
  };
}

function toDbOrgSettings(o) {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    name: o.name || 'Northstar Studio',
    name_ta: o.name_ta || '',
    tagline: o.tagline || '',
    tagline_ta: o.tagline_ta || '',
    address: o.address || '',
    address_ta: o.address_ta || '',
    phone: o.phone || '',
    whatsapp: o.whatsapp || '',
    website: o.website || '',
    email: o.email || '',
    instagram: o.instagram || '',
    facebook: o.facebook || '',
    logo_url: o.logo || '',
    footer_notes: o.footerNotes || '',
    footer_notes_ta: o.footerNotes_ta || '',
    terms_conditions: o.termsConditions || '',
    terms_conditions_ta: o.termsConditions_ta || ''
  };
}

function fromDbOrgSettings(r) {
  return {
    name: r.name,
    name_ta: r.name_ta || '',
    tagline: r.tagline || '',
    tagline_ta: r.tagline_ta || '',
    address: r.address || '',
    address_ta: r.address_ta || '',
    phone: r.phone || '',
    whatsapp: r.whatsapp || '',
    website: r.website || '',
    email: r.email || '',
    instagram: r.instagram || '',
    facebook: r.facebook || '',
    logo: r.logo_url || '',
    footerNotes: r.footer_notes || '',
    footerNotes_ta: r.footer_notes_ta || '',
    termsConditions: r.terms_conditions || '',
    termsConditions_ta: r.terms_conditions_ta || ''
  };
}

function toDbBillSettings(b) {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    currency: b.currency || 'INR',
    show_tagline: b.showTagline !== false,
    show_social_handles: b.showSocialHandles !== false,
    col_product_label: b.colProductLabel || 'Product / Service',
    col_product_label_ta: b.colProductLabel_ta || '',
    col_qty_label: b.colQtyLabel || 'Quantity',
    col_qty_label_ta: b.colQtyLabel_ta || '',
    col_price_label: b.colPriceLabel || 'Price per unit',
    col_price_label_ta: b.colPriceLabel_ta || '',
    col_total_label: b.colTotalLabel || 'Amount',
    col_total_label_ta: b.colTotalLabel_ta || '',
    default_notes: b.defaultNotes || '',
    default_notes_ta: b.defaultNotes_ta || '',
    footer_message: b.footerMessage || '',
    footer_message_ta: b.footerMessage_ta || '',
    official_name: b.officialName || '',
    official_contact: b.officialContact || '',
    gpay_number: b.gpayNumber || '',
    official_signature_label: b.officialSignatureLabel || '',
    official_signature_label_ta: b.officialSignatureLabel_ta || '',
    customer_signature_label: b.customerSignatureLabel || '',
    customer_signature_label_ta: b.customerSignatureLabel_ta || ''
  };
}

function fromDbBillSettings(r) {
  return {
    currency: r.currency || 'INR',
    showTagline: r.show_tagline !== false,
    showSocialHandles: r.show_social_handles !== false,
    colProductLabel: r.col_product_label || 'Product / Service',
    colProductLabel_ta: r.col_product_label_ta || '',
    colQtyLabel: r.col_qty_label || 'Quantity',
    colQtyLabel_ta: r.col_qty_label_ta || '',
    colPriceLabel: r.col_price_label || 'Price per unit',
    colPriceLabel_ta: r.col_price_label_ta || '',
    colTotalLabel: r.col_total_label || 'Amount',
    colTotalLabel_ta: r.col_total_label_ta || '',
    defaultNotes: r.default_notes || '',
    defaultNotes_ta: r.default_notes_ta || '',
    footerMessage: r.footer_message || '',
    footerMessage_ta: r.footer_message_ta || '',
    officialName: r.official_name || '',
    officialContact: r.official_contact || '',
    gpayNumber: r.gpay_number || '',
    officialSignatureLabel: r.official_signature_label || '',
    officialSignatureLabel_ta: r.official_signature_label_ta || '',
    customerSignatureLabel: r.customer_signature_label || '',
    customerSignatureLabel_ta: r.customer_signature_label_ta || ''
  };
}

export {
  isSupabaseConfigured,
  sbSelect,
  sbUpsert,
  sbDelete,
  toDbCustomer,
  fromDbCustomer,
  toDbProduct,
  fromDbProduct,
  toDbOrder,
  fromDbOrder,
  toDbBill,
  fromDbBill,
  toDbOrgSettings,
  fromDbOrgSettings,
  toDbBillSettings,
  fromDbBillSettings
};
