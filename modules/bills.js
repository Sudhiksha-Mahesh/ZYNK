// modules/bills.js – Master Bills, Invoicing, Viewing, Editing & Image Export Module

import {
  getAll,
  getSettings,
  updateItem,
  deleteItem,
  logActivity,
  KEYS
} from '../js/mock-data.js';
import { getMediaAsset } from '../js/idb-storage.js';
import { getSession } from '../js/auth.js';
import { checkPermission } from '../js/permissions.js';
import { showToast, formatCurrency } from '../js/utils/ui.js';
import { GOOGLE_DRIVE_FOLDER_URL } from '../js/drive-config.js';

/**
 * Check if a bill can be deleted.
 * Unpaid or partially paid bills can be deleted.
 * Fully paid bills can be deleted ONLY within 24 hours of full payment.
 */
function canDeleteBill(bill) {
  if (!bill) return { canDelete: false, reason: 'Bill not found' };
  const isFullyPaid = bill.status === 'Paid' || (Number(bill.balance) || 0) <= 0;
  if (!isFullyPaid) {
    return { canDelete: true };
  }
  // Full payment check: within 24 hours
  const fullPayTime = bill.fullPaymentTimestamp || (bill.date ? new Date(bill.date).getTime() : Date.now());
  const hoursElapsed = (Date.now() - fullPayTime) / (1000 * 60 * 60);
  if (hoursElapsed <= 24) {
    const hoursLeft = Math.max(1, Math.round(24 - hoursElapsed));
    return { canDelete: true, hoursLeft };
  }
  return { canDelete: false, reason: 'Full payment was completed more than 24 hours ago. This bill can no longer be deleted.' };
}

/**
 * Delete a bill and unlock its associated order so the order can be edited again.
 */
function deleteBillAndUnlockOrder(billId, session) {
  const bills = getAll(KEYS.bills);
  const bill = bills.find(b => b.id === billId);
  if (!bill) return { success: false, message: 'Bill not found' };

  const check = canDeleteBill(bill);
  if (!check.canDelete) {
    return { success: false, message: check.reason };
  }

  // Delete bill
  deleteItem('bills', b => b.id === billId);

  // Unlink associated order if exists
  if (bill.orderId) {
    updateItem('orders', o => o.id === bill.orderId, {
      hasBill: false,
      billId: null
    });
  }

  logActivity(
    `Bill ${bill.id} deleted by ${session.name}. Associated order ${bill.orderId || ''} unlocked for editing.`,
    'red',
    bill.id,
    session.name
  );

  return {
    success: true,
    message: `Bill ${bill.id} deleted. Order ${bill.orderId || ''} is now unlocked and can be edited.`
  };
}

/**
 * Print only the actual generated document via an isolated iframe.
 */
function printDocumentOnly(docElement, docTitle = 'Invoice') {
  if (!docElement) return;
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${docTitle}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
        <link rel="stylesheet" href="css/variables.css" />
        <link rel="stylesheet" href="css/base.css" />
        <link rel="stylesheet" href="css/components.css" />
        <style>
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          * {
            box-sizing: border-box;
          }
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            font-family: 'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .bill-paper,
          #printableOrderDocument {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            background: #ffffff !important;
            font-family: 'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif !important;
          }
          .lang-ta {
            font-family: 'Noto Sans Tamil', 'Plus Jakarta Sans', sans-serif !important;
          }
        </style>
      </head>
      <body>
        ${docElement.outerHTML}
      </body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 1500);
  }, 400);
}

const BILL_TRANSLATIONS_TA = {
  taxInvoice: 'வரி விலைப்பட்டியல்',
  invoice: 'விலைப்பட்டியல்',
  orderRef: 'ஆர்டர் குறிப்பு:',
  billDate: 'பில் தேதி:',
  billedTo: 'வாடிக்கையாளர் விவரங்கள்:',
  phone: 'தொலைபேசி:',
  paymentStatus: 'கட்டண நிலை:',
  issuedBy: 'வழங்கியவர்:',
  colProduct: 'பொருள் / சேவை',
  colQty: 'அளவு',
  colPrice: 'விலை',
  colTotal: 'தொகை',
  subtotal: 'கூட்டுத்தொகை:',
  advancePaid: 'முன்பணம் (ஆர்டர்):',
  additionalPayments: 'கூடுதல் செலுத்துதல்கள்:',
  totalPaid: 'செலுத்தப்பட்ட மொத்தத் தொகை:',
  remainingBalance: 'நிலுவைத் தொகை:',
  invoiceNotes: 'விலைப்பட்டியல் குறிப்புகள்:',
  customerSignature: 'வாடிக்கையாளர் கையொப்பம்',
  authorizedSignature: 'அங்கீகரிக்கப்பட்ட கையொப்பம்',
  forOrg: 'நிறுவனத்திற்காக',
  footerMessage: 'தங்கள் வணிகத்திற்கு நன்றி! கூடை முதல் பணம் வரை, மிக எளிதாக.',
  statusPaid: 'செலுத்தப்பட்டது',
  statusPartiallyPaid: 'பகுதி செலுத்தப்பட்டது',
  statusUnpaid: 'செலுத்தப்படவில்லை',
  none: 'எதுவுமில்லை'
};

function renderBillDocumentHTML(bill, language, org, billCfg, orgLogoData) {
  const isTa = language === 'ta';
  const cur = billCfg.currency || 'INR';
  const paymentsList = Array.isArray(bill.payments) ? bill.payments : [];
  const advancePayment = paymentsList.find(p => p.method.includes('Advance'))?.amount || (bill.paidAmount > 0 && paymentsList.length === 0 ? bill.paidAmount : 0);
  const additionalPayments = paymentsList.filter(p => !p.method.includes('Advance')).reduce((sum, p) => sum + Number(p.amount), 0);

  const orgName = isTa ? (org.name_ta || org.name || 'Northstar Studio') : (org.name || 'Northstar Studio');
  const orgTagline = isTa ? (org.tagline_ta || org.tagline || '') : (org.tagline || '');
  const orgAddress = isTa ? (org.address_ta || org.address || '') : (org.address || '');

  const customerName = isTa ? (bill.customer_ta || bill.customer) : bill.customer;
  const customerAddress = isTa ? (bill.address_ta || bill.address || 'முகவரி கோப்பில் உள்ளது') : (bill.address || 'Address provided on file');

  const titleText = isTa ? BILL_TRANSLATIONS_TA.taxInvoice : 'TAX INVOICE';
  const orderRefLabel = isTa ? BILL_TRANSLATIONS_TA.orderRef : 'Order Ref:';
  const billDateLabel = isTa ? BILL_TRANSLATIONS_TA.billDate : 'Bill Date:';
  const billedToLabel = isTa ? BILL_TRANSLATIONS_TA.billedTo : 'Billed To:';
  const phoneLabel = isTa ? BILL_TRANSLATIONS_TA.phone : 'Phone:';
  const paymentStatusLabel = isTa ? BILL_TRANSLATIONS_TA.paymentStatus : 'Payment Status:';
  const issuedByLabel = isTa ? BILL_TRANSLATIONS_TA.issuedBy : 'Issued By:';

  let statusText = bill.status;
  if (isTa) {
    if (bill.status === 'Paid') statusText = BILL_TRANSLATIONS_TA.statusPaid;
    else if (bill.status === 'Partially paid') statusText = BILL_TRANSLATIONS_TA.statusPartiallyPaid;
    else if (bill.status === 'Unpaid') statusText = BILL_TRANSLATIONS_TA.statusUnpaid;
  }

  const colProd = isTa ? (billCfg.colProductLabel_ta || billCfg.colProductLabel || BILL_TRANSLATIONS_TA.colProduct) : (billCfg.colProductLabel || 'Product / Service');
  const colQty = isTa ? (billCfg.colQtyLabel_ta || billCfg.colQtyLabel || BILL_TRANSLATIONS_TA.colQty) : (billCfg.colQtyLabel || 'Quantity');
  const colPrice = isTa ? (billCfg.colPriceLabel_ta || billCfg.colPriceLabel || BILL_TRANSLATIONS_TA.colPrice) : (billCfg.colPriceLabel || 'Price per unit');
  const colTotal = isTa ? (billCfg.colTotalLabel_ta || billCfg.colTotalLabel || BILL_TRANSLATIONS_TA.colTotal) : (billCfg.colTotalLabel || 'Amount');

  const subtotalLabel = isTa ? BILL_TRANSLATIONS_TA.subtotal : 'Subtotal / Invoiced:';
  const advanceLabel = isTa ? BILL_TRANSLATIONS_TA.advancePaid : 'Advance Paid (Order):';
  const addlPaymentsLabel = isTa ? BILL_TRANSLATIONS_TA.additionalPayments : 'Additional Payments:';
  const totalPaidLabel = isTa ? BILL_TRANSLATIONS_TA.totalPaid : 'Total Amount Paid:';
  const remainingLabel = isTa ? BILL_TRANSLATIONS_TA.remainingBalance : 'Remaining Balance:';

  const notesHeader = isTa ? BILL_TRANSLATIONS_TA.invoiceNotes : 'Invoice Notes:';
  const notesBody = isTa ? (bill.notes_ta || bill.notes || billCfg.defaultNotes_ta || billCfg.defaultNotes || '15 நாட்களுக்குள் பணம் செலுத்தப்பட வேண்டும்.') : (bill.notes || billCfg.defaultNotes || 'Payment is due within 15 days of invoice date.');

  const custSigLabel = isTa ? (billCfg.customerSignatureLabel_ta || billCfg.customerSignatureLabel || BILL_TRANSLATIONS_TA.customerSignature) : (billCfg.customerSignatureLabel || 'Customer Signature');
  const authSigLabel = isTa ? (billCfg.officialSignatureLabel_ta || billCfg.officialSignatureLabel || BILL_TRANSLATIONS_TA.authorizedSignature) : (billCfg.officialSignatureLabel || 'Authorized Signature');
  const forOrgText = isTa ? `${BILL_TRANSLATIONS_TA.forOrg} ${orgName}` : `For ${org.name || 'Northstar Studio'}`;

  const footerMsg = isTa ? (billCfg.footerMessage_ta || billCfg.footerMessage || BILL_TRANSLATIONS_TA.footerMessage) : (billCfg.footerMessage || 'Thank you for your business! From cart to cash, effortlessly.');

  return `
    <div id="printableBillDocument" class="bill-paper ${isTa ? 'lang-ta' : ''}" style="box-shadow: 0 4px 16px rgba(0,0,0,0.06); margin: 0 auto; background: #ffffff; ${isTa ? "font-family: 'Noto Sans Tamil', 'Plus Jakarta Sans', sans-serif;" : ''}">
      <!-- Bill Header -->
      <div class="bill-paper-header">
        <div>
          ${(orgLogoData || org.logo || 'assets/logo.svg') ? `<img src="${orgLogoData || org.logo || 'assets/logo.svg'}" class="bill-paper-logo" alt="Logo" style="max-height: 48px; max-width: 180px; object-fit: contain; margin-bottom: 6px;" />` : `<div style="font-size: 1.4rem; font-weight: 800; color: var(--color-primary-700); letter-spacing: -0.02em;">${orgName}</div>`}
          ${billCfg.showTagline && orgTagline ? `<div style="font-size: 0.78rem; color: #64748b; font-style: italic; margin-top: 2px;">${orgTagline}</div>` : ''}
          <div style="font-size: 0.76rem; color: #475569; margin-top: 6px; max-width: 300px; line-height: 1.4;">
            ${orgAddress || 'Indiranagar 100ft Road, Bengaluru, Karnataka 560038'}<br />
            Ph: ${org.phone || '+91 80 4123 4567'} • WhatsApp: ${org.whatsapp || '+91 98765 43210'}<br />
            ${org.website || 'https://northstar.studio'}
          </div>
        </div>

        <div class="bill-invoice-title">
          <h2 style="${isTa ? "font-family: 'Noto Sans Tamil', sans-serif; font-size: 1.25rem;" : ''}">${titleText}</h2>
          <div style="font-size: 0.88rem; font-weight: 700; color: var(--color-text-main); margin-top: 4px; font-family: var(--font-mono);">${bill.id}</div>
          <div style="font-size: 0.76rem; color: #64748b;">${orderRefLabel} ${bill.orderId || '—'}</div>
          <div style="font-size: 0.76rem; color: #64748b;">${billDateLabel} ${bill.date}</div>
        </div>
      </div>

      <!-- Customer Meta -->
      <div style="display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 0.8rem; background: #fafbfc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px;">
        <div>
          <span style="font-size: 0.72rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">${billedToLabel}</span>
          <div style="font-weight: 700; color: #0f172a; font-size: 0.92rem; margin-top: 2px;">${customerName}</div>
          <div style="color: #475569; margin-top: 2px; max-width: 320px;">${customerAddress}</div>
          <div style="color: #64748b; margin-top: 2px;">${phoneLabel} ${bill.phone || '—'}</div>
        </div>
        <div style="text-align: right;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">${paymentStatusLabel}</span>
          <div style="font-weight: 700; font-size: 0.95rem; color: ${bill.status === 'Paid' ? '#059669' : (bill.status === 'Partially paid' ? '#d97706' : '#dc2626')}; margin-top: 2px;">
            ${statusText}
          </div>
          <div style="color: #64748b; margin-top: 4px;">${issuedByLabel} ${bill.createdBy || 'Alex Morgan'}</div>
        </div>
      </div>

      <!-- Items Table with Customized Column Labels -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 0.82rem;">
        <thead>
          <tr style="background: #f1f5f9; border-top: 1px solid #cbd5e1; border-bottom: 2px solid #94a3b8;">
            <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">${colProd}</th>
            <th style="padding: 8px 10px; text-align: center; font-weight: 700; color: #334155; width: 80px;">${colQty}</th>
            <th style="padding: 8px 10px; text-align: right; font-weight: 700; color: #334155; width: 110px;">${colPrice}</th>
            <th style="padding: 8px 10px; text-align: right; font-weight: 700; color: #334155; width: 120px;">${colTotal}</th>
          </tr>
        </thead>
        <tbody>
          ${(bill.items || []).map(item => {
            const itName = isTa ? (item.name_ta || item.name) : item.name;
            const itUnit = isTa ? (item.unit_ta || item.unit || '') : (item.unit || '');
            return `
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px 10px; font-weight: 500; color: #1e293b;">${itName}</td>
              <td style="padding: 8px 10px; text-align: center;">${item.qty} ${itUnit}</td>
              <td style="padding: 8px 10px; text-align: right;">${formatCurrency(item.price, cur)}</td>
              <td style="padding: 8px 10px; text-align: right; font-weight: 700; color: #0f172a;">${formatCurrency(item.amount, cur)}</td>
            </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <!-- Bill Financial Summary -->
      <div style="display: flex; justify-content: flex-end; margin-bottom: 20px;">
        <div style="width: 290px; font-size: 0.82rem; background: #fafbfc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 14px;">
          <div style="display: flex; justify-content: space-between; padding: 3px 0; color: #475569;">
            <span>${subtotalLabel}</span>
            <span style="font-weight: 600;">${formatCurrency(bill.amount, cur)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 3px 0; color: #059669;">
            <span>${advanceLabel}</span>
            <span>${formatCurrency(advancePayment, cur)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 3px 0; color: #059669;">
            <span>${addlPaymentsLabel}</span>
            <span>${formatCurrency(additionalPayments, cur)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 4px 0; border-top: 1px dashed #cbd5e1; font-weight: 700; color: #059669;">
            <span>${totalPaidLabel}</span>
            <span>${formatCurrency(bill.paidAmount || 0, cur)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; border-top: 2px solid #0f172a; font-weight: 800; font-size: 0.95rem; color: ${(bill.balance || 0) > 0 ? '#d97706' : '#059669'};">
            <span>${remainingLabel}</span>
            <span>${formatCurrency(bill.balance || 0, cur)}</span>
          </div>
        </div>
      </div>

      <!-- GPay Number (Optional) -->
      ${(() => {
        const gpay = billCfg.gpayNumber !== undefined ? billCfg.gpayNumber : (getSettings('bill').gpayNumber || '');
        if (!gpay || !gpay.trim()) return '';
        return `
          <div style="margin-bottom: 14px; padding: 8px 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; font-size: 0.8rem; color: #166534; display: flex; align-items: center; justify-content: space-between;">
            <strong>${isTa ? 'GPay / UPI எண்:' : 'GPay Number:'}</strong>
            <span style="font-weight: 700; font-family: var(--font-mono);">${gpay.trim()}</span>
          </div>
        `;
      })()}

      <!-- Notes -->
      <div style="margin-bottom: 22px; padding: 10px 14px; background: #fafbfc; border-left: 3px solid var(--color-primary-600); border-radius: 4px; font-size: 0.78rem; color: #475569;">
        <strong>${notesHeader}</strong><br />
        ${notesBody}
      </div>

      <!-- Signature Section -->
      <div style="display: flex; justify-content: space-between; margin-top: 36px; padding-top: 14px; border-top: 1px dashed #cbd5e1; font-size: 0.78rem;">
        <div style="text-align: center; width: 180px;">
          <div style="height: 38px;"></div>
          <div style="border-top: 1px solid #64748b; padding-top: 4px; font-weight: 600; color: #334155;">
            ${custSigLabel}
          </div>
        </div>

        <div style="text-align: center; width: 220px;">
          <div style="font-size: 0.74rem; color: #64748b; margin-bottom: 2px;">${forOrgText}</div>
          <div style="font-weight: 700; color: #0f172a;">${billCfg.officialName || 'Alex Morgan'}</div>
          <div style="font-size: 0.7rem; color: #64748b;">${billCfg.officialContact || '+91 98765 40000'}</div>
          <div style="border-top: 1px solid #64748b; margin-top: 8px; padding-top: 4px; font-weight: 600; color: #334155;">
            ${authSigLabel}
          </div>
        </div>
      </div>

      <!-- Footer Message & Social Handles -->
      <div style="text-align: center; margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 0.75rem; color: #64748b;">
        <div style="font-weight: 600; color: #334155; margin-bottom: 4px;">
          ${footerMsg}
        </div>
        ${billCfg.showSocialHandles && (org.instagram || org.facebook) ? `
          <div style="font-size: 0.7rem; color: #94a3b8;">
            ${org.instagram ? `Instagram: ${org.instagram}` : ''} ${org.facebook ? `• Facebook: ${org.facebook}` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

let state = {
  searchQuery: '',
  statusFilter: 'all',
  customerFilter: 'all',
  amountRangeFilter: 'all',
  langFilter: 'all',
  dateFilter: '',
  sortBy: 'date_desc',
  currentPage: 1,
  pageSize: 7
};

const LOGO_STORAGE_KEY = 'org_logo_current';

async function renderBillsModule(container) {
  const session = getSession() || { name: 'Alex Morgan', role: 'admin' };
  const bills = getAll('bills');
  const orgLogoData = await getMediaAsset(LOGO_STORAGE_KEY) || getSettings('org').logo || 'assets/logo.svg';

  const totalBilled = bills.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const totalReceived = bills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);
  const totalOutstanding = bills.reduce((sum, b) => sum + (Number(b.balance) || 0), 0);
  const paidCount = bills.filter(b => b.status === 'Paid').length;
  const partialCount = bills.filter(b => b.status === 'Partially paid').length;
  const unpaidCount = bills.filter(b => b.status === 'Unpaid').length;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 20px;">
      <!-- Page Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Bills & Tax Invoices</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Invoices generated from completed orders, payment collection tracking, and printable receipts.
          </p>
        </div>
        <div>
          <a href="#orders" class="btn btn-outline">
            <i data-lucide="shopping-cart" style="width: 15px; height: 15px;"></i>
            <span>View Orders to Incur Bills</span>
          </a>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px;">
        <div class="card" style="padding: 12px 16px;">
          <span style="font-size: 0.72rem; font-weight: 700; color: var(--color-text-muted); text-transform: uppercase;">Total Billed</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: var(--color-text-main); margin-top: 2px;">${formatCurrency(totalBilled)}</div>
          <span style="font-size: 0.72rem; color: var(--color-text-muted);">${bills.length} invoices issued</span>
        </div>
        <div class="card" style="padding: 12px 16px; border-left: 3px solid #059669;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #059669; text-transform: uppercase;">Total Received</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: #059669; margin-top: 2px;">${formatCurrency(totalReceived)}</div>
          <span style="font-size: 0.72rem; color: #059669; font-weight: 600;">${paidCount} fully settled</span>
        </div>
        <div class="card" style="padding: 12px 16px; border-left: 3px solid #d97706;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #d97706; text-transform: uppercase;">Outstanding Balance</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: #d97706; margin-top: 2px;">${formatCurrency(totalOutstanding)}</div>
          <span style="font-size: 0.72rem; color: #d97706; font-weight: 600;">${partialCount + unpaidCount} awaiting payment</span>
        </div>
      </div>

      <!-- Main Listing Card -->
      <div class="card">
        <!-- Search and Filter Bar -->
        <div class="filters-bar">
          <div class="filter-group-left">
            <div class="search-input-wrapper">
              <i data-lucide="search" style="width: 15px; height: 15px;"></i>
              <input
                type="text"
                id="billsSearchInput"
                class="search-input"
                placeholder="Search by bill #, order #, customer..."
                value="${state.searchQuery}"
              />
            </div>

            <!-- Status Filter -->
            <select id="billStatusFilter" class="filter-select">
              <option value="all" ${state.statusFilter === 'all' ? 'selected' : ''}>Status: All</option>
              <option value="Paid" ${state.statusFilter === 'Paid' ? 'selected' : ''}>Paid</option>
              <option value="Partially paid" ${state.statusFilter === 'Partially paid' ? 'selected' : ''}>Partially Paid</option>
              <option value="Unpaid" ${state.statusFilter === 'Unpaid' ? 'selected' : ''}>Unpaid</option>
            </select>

            <!-- Customer Filter -->
            <select id="billCustomerFilter" class="filter-select">
              <option value="all">Customer: All</option>
            </select>

            <!-- Amount Range -->
            <select id="billAmountFilter" class="filter-select">
              <option value="all" ${state.amountRangeFilter === 'all' ? 'selected' : ''}>Amount: All</option>
              <option value="under_5000" ${state.amountRangeFilter === 'under_5000' ? 'selected' : ''}>Under ₹5,000</option>
              <option value="5000_20000" ${state.amountRangeFilter === '5000_20000' ? 'selected' : ''}>₹5,000 – ₹20,000</option>
              <option value="above_20000" ${state.amountRangeFilter === 'above_20000' ? 'selected' : ''}>Above ₹20,000</option>
            </select>

            <!-- Language Filter -->
            <select id="billLangFilter" class="filter-select">
              <option value="all" ${state.langFilter === 'all' ? 'selected' : ''}>Language: All</option>
              <option value="en" ${state.langFilter === 'en' ? 'selected' : ''}>English</option>
              <option value="ta" ${state.langFilter === 'ta' ? 'selected' : ''}>தமிழ் (Tamil)</option>
            </select>

            <!-- Date Filter -->
            <div style="display: flex; align-items: center; gap: 4px;">
              <span style="font-size: 0.74rem; color: var(--color-text-muted); font-weight: 600;">Date:</span>
              <input type="date" id="billDateFilterInput" class="filter-select" style="padding: 6px 8px;" value="${state.dateFilter}" />
            </div>

            <button id="clearBillsFiltersBtn" class="btn btn-ghost btn-sm" title="Clear all filters">
              <i data-lucide="x-circle" style="width: 14px; height: 14px;"></i>
              <span>Clear</span>
            </button>
          </div>

          <div class="filter-group-right">
            <label style="font-size: 0.8rem; color: var(--color-text-secondary); font-weight: 600;">Sort:</label>
            <select id="billSortSelect" class="filter-select">
              <option value="date_desc" ${state.sortBy === 'date_desc' ? 'selected' : ''}>Date (Newest First)</option>
              <option value="date_asc" ${state.sortBy === 'date_asc' ? 'selected' : ''}>Date (Oldest First)</option>
              <option value="amount_desc" ${state.sortBy === 'amount_desc' ? 'selected' : ''}>Total Amount (High–Low)</option>
              <option value="amount_asc" ${state.sortBy === 'amount_asc' ? 'selected' : ''}>Total Amount (Low–High)</option>
              <option value="balance_desc" ${state.sortBy === 'balance_desc' ? 'selected' : ''}>Outstanding Balance</option>
            </select>
          </div>
        </div>

        <!-- Table Container -->
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>BILL NUMBER</th>
                <th>ORDER REF</th>
                <th>CUSTOMER NAME</th>
                <th>CONTACT</th>
                <th>BILL DATE</th>
                <th>TOTAL AMOUNT</th>
                <th>AMOUNT PAID</th>
                <th>BALANCE</th>
                <th>STATUS</th>
                <th>ISSUED BY</th>
                <th style="text-align: right;">ACTIONS</th>
              </tr>
            </thead>
            <tbody id="billsTableBody"></tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pagination-bar" id="billsPaginationBar"></div>
      </div>
    </div>

    <!-- Modals Host -->
    <div id="billModal" class="modal-overlay"></div>
  `;

  populateCustomerDropdown(container);
  attachEventListeners(container, session, orgLogoData);
  renderTableRows(container, session, orgLogoData);

  if (window.lucide) window.lucide.createIcons();
}

function populateCustomerDropdown(container) {
  const bills = getAll('bills');
  const custSelect = container.querySelector('#billCustomerFilter');
  const uniqueCusts = [...new Set(bills.map(b => b.customer).filter(Boolean))].sort();

  custSelect.innerHTML = `
    <option value="all">Customer: All</option>
    ${uniqueCusts.map(c => `<option value="${c}" ${state.customerFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
  `;
}

function getFilteredAndSortedBills() {
  const raw = getAll('bills');
  const q = state.searchQuery.trim().toLowerCase();

  let filtered = raw.filter(b => {
    const matchSearch =
      !q ||
      (b.id && b.id.toLowerCase().includes(q)) ||
      (b.orderId && b.orderId.toLowerCase().includes(q)) ||
      (b.customer && b.customer.toLowerCase().includes(q)) ||
      (b.phone && b.phone.toLowerCase().includes(q));

    if (!matchSearch) return false;

    if (state.statusFilter !== 'all' && b.status.toLowerCase() !== state.statusFilter.toLowerCase()) return false;
    if (state.customerFilter !== 'all' && b.customer !== state.customerFilter) return false;
    if (state.langFilter !== 'all' && (b.language || 'en') !== state.langFilter) return false;
    if (state.dateFilter && b.date !== state.dateFilter) return false;

    const amt = Number(b.amount || 0);
    if (state.amountRangeFilter === 'under_5000' && amt >= 5000) return false;
    if (state.amountRangeFilter === '5000_20000' && (amt < 5000 || amt > 20000)) return false;
    if (state.amountRangeFilter === 'above_20000' && amt <= 20000) return false;

    return true;
  });

  filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'date_asc':
        return (a.date || '').localeCompare(b.date || '');
      case 'amount_desc':
        return (b.amount || 0) - (a.amount || 0);
      case 'amount_asc':
        return (a.amount || 0) - (b.amount || 0);
      case 'balance_desc':
        return (b.balance || 0) - (a.balance || 0);
      case 'date_desc':
      default:
        return (b.date || '').localeCompare(a.date || '');
    }
  });

  return filtered;
}

function renderTableRows(container, session, orgLogoData) {
  const tbody = container.querySelector('#billsTableBody');
  const paginationBar = container.querySelector('#billsPaginationBar');
  const bills = getFilteredAndSortedBills();

  const total = bills.length;
  const totalPages = Math.ceil(total / state.pageSize) || 1;
  if (state.currentPage > totalPages) state.currentPage = totalPages;

  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageItems = bills.slice(startIdx, startIdx + state.pageSize);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align: center; padding: 48px 16px; color: var(--color-text-muted);">
          <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
            <i data-lucide="file-text" style="width: 32px; height: 32px; opacity: 0.5;"></i>
            <span style="font-size: 0.95rem; font-weight: 600;">No bills found</span>
            <span style="font-size: 0.8rem;">Convert completed orders to issue new bills.</span>
          </div>
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems.map(b => {
      let badgeClass = 'badge-unpaid';
      if (b.status === 'Paid') badgeClass = 'badge-paid';
      else if (b.status === 'Partially paid') badgeClass = 'badge-partially-paid';

      const canRecordPayment = checkPermission(session.role, 'record_payments') && b.balance > 0;

      return `
        <tr>
          <td>
            <div style="display: flex; flex-direction: column;">
              <span style="font-weight: 700; color: var(--color-text-main); font-size: 0.88rem; font-family: var(--font-mono);">${b.id}</span>
              ${b.language === 'ta' ? `<span class="badge tamil-badge" style="width: fit-content; font-size: 0.65rem; margin-top: 2px;">தமிழ்</span>` : ''}
            </div>
          </td>
          <td>
            <a href="#orders" style="font-size: 0.78rem; font-family: var(--font-mono); color: var(--color-primary-700); font-weight: 600;" title="View original order">
              ${b.orderId || '—'}
            </a>
          </td>
          <td>
            <span style="font-weight: 600; color: var(--color-text-main);">${b.customer}</span>
            ${b.customer_ta ? `<span style="display: block; font-size: 0.75rem; color: #0284c7; font-family: var(--font-tamil);">${b.customer_ta}</span>` : ''}
          </td>
          <td style="font-size: 0.82rem;">${b.phone || '—'}</td>
          <td style="font-size: 0.82rem; color: var(--color-text-secondary);">${b.date}</td>
          <td>
            <span style="font-weight: 700; color: var(--color-text-main);">${formatCurrency(b.amount)}</span>
          </td>
          <td style="font-weight: 600; color: #059669;">
            ${formatCurrency(b.paidAmount || 0)}
          </td>
          <td>
            <span style="font-weight: 700; color: ${(b.balance || 0) > 0 ? '#d97706' : '#059669'};">
              ${formatCurrency(b.balance || 0)}
            </span>
          </td>
          <td>
            <span class="badge ${badgeClass}">${b.status}</span>
          </td>
          <td style="font-size: 0.78rem; color: var(--color-text-muted);">${b.createdBy || 'Alex Morgan'}</td>
          <td style="text-align: right;">
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px;">
              <!-- View Invoice Document -->
              <button class="btn btn-outline btn-sm action-view-bill-btn" data-id="${b.id}" title="View & Print Official Bill">
                View
              </button>

              <!-- Edit Bill Button (Only editable till full amount is paid) -->
              ${(b.balance || 0) > 0 ? `
                <button class="btn btn-outline btn-sm action-edit-bill-btn" data-id="${b.id}" title="Edit Bill Amount Paid">
                  Edit
                </button>
              ` : `
                <button class="btn btn-outline btn-sm action-edit-bill-btn" data-id="${b.id}" disabled title="Bill is fully paid and cannot be edited">
                  Edit
                </button>
              `}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Pagination bar
  paginationBar.innerHTML = `
    <span>Showing <strong>${total > 0 ? startIdx + 1 : 0}</strong> to <strong>${Math.min(startIdx + state.pageSize, total)}</strong> of <strong>${total}</strong> bills</span>
    <div class="pagination-controls">
      <button class="btn btn-outline btn-sm" id="prevBillPageBtn" ${state.currentPage <= 1 ? 'disabled' : ''}>
        Previous
      </button>
      <span style="padding: 0 8px; font-weight: 600;">${state.currentPage} / ${totalPages}</span>
      <button class="btn btn-outline btn-sm" id="nextBillPageBtn" ${state.currentPage >= totalPages ? 'disabled' : ''}>
        Next
      </button>
    </div>
  `;

  // Attach actions
  tbody.querySelectorAll('.action-view-bill-btn').forEach(btn => {
    btn.addEventListener('click', () => openBillDetailModal(container, btn.dataset.id, session, orgLogoData));
  });

  tbody.querySelectorAll('.action-edit-bill-btn').forEach(btn => {
    btn.addEventListener('click', () => openEditBillModal(container, btn.dataset.id, session, orgLogoData));
  });

  const prevBtn = paginationBar.querySelector('#prevBillPageBtn');
  const nextBtn = paginationBar.querySelector('#nextBillPageBtn');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (state.currentPage > 1) {
        state.currentPage--;
        renderTableRows(container, session, orgLogoData);
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (state.currentPage < totalPages) {
        state.currentPage++;
        renderTableRows(container, session, orgLogoData);
      }
    });
  }

  if (window.lucide) window.lucide.createIcons();
}

function attachEventListeners(container, session, orgLogoData) {
  const searchInput = container.querySelector('#billsSearchInput');
  const statusSelect = container.querySelector('#billStatusFilter');
  const custSelect = container.querySelector('#billCustomerFilter');
  const amountSelect = container.querySelector('#billAmountFilter');
  const langSelect = container.querySelector('#billLangFilter');
  const dateInput = container.querySelector('#billDateFilterInput');
  const sortSelect = container.querySelector('#billSortSelect');
  const clearBtn = container.querySelector('#clearBillsFiltersBtn');

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session, orgLogoData);
  });

  statusSelect.addEventListener('change', (e) => {
    state.statusFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session, orgLogoData);
  });

  custSelect.addEventListener('change', (e) => {
    state.customerFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session, orgLogoData);
  });

  amountSelect.addEventListener('change', (e) => {
    state.amountRangeFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session, orgLogoData);
  });

  if (langSelect) {
    langSelect.addEventListener('change', (e) => {
      state.langFilter = e.target.value;
      state.currentPage = 1;
      renderTableRows(container, session, orgLogoData);
    });
  }

  dateInput.addEventListener('change', (e) => {
    state.dateFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session, orgLogoData);
  });

  sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderTableRows(container, session, orgLogoData);
  });

  clearBtn.addEventListener('click', () => {
    state.searchQuery = '';
    state.statusFilter = 'all';
    state.customerFilter = 'all';
    state.amountRangeFilter = 'all';
    state.langFilter = 'all';
    state.dateFilter = '';
    searchInput.value = '';
    statusSelect.value = 'all';
    custSelect.value = 'all';
    amountSelect.value = 'all';
    if (langSelect) langSelect.value = 'all';
    dateInput.value = '';
    state.currentPage = 1;
    renderTableRows(container, session, orgLogoData);
    showToast('Filters cleared.');
  });
}

/** Open Bill Detail Document Preview Modal with Image Export, Print & Payment Navigation */
function openBillDetailModal(container, billId, session, orgLogoData) {
  const modal = container.querySelector('#billModal');
  const bills = getAll('bills');
  const bill = bills.find(b => b.id === billId);
  if (!bill) return;

  // Use snapshots if available, otherwise current settings
  const org = bill.snapshotOrg || getSettings('org');
  const billCfg = bill.snapshotBillCfg || getSettings('bill');
  const currentLang = bill.language || 'en';

  modal.innerHTML = `
    <div class="modal-box modal-lg" style="max-width: 880px;">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 38px; height: 38px; border-radius: var(--radius-md); background: var(--color-primary-50); color: var(--color-primary-700); font-weight: 800; display: flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 0.95rem; border: 1px solid var(--color-primary-200);">
            INV
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <h3 style="margin: 0; font-family: var(--font-mono);">${bill.id}</h3>
              <span class="badge ${bill.status === 'Paid' ? 'badge-paid' : (bill.status === 'Partially paid' ? 'badge-partially-paid' : 'badge-unpaid')}">
                ${bill.status}
              </span>
            </div>
            <p style="font-size: 0.78rem; color: var(--color-text-muted); margin: 0;">Ref: Order ${bill.orderId} • Issued on ${bill.date}</p>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 6px; background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 2px 8px;">
            <i data-lucide="globe" style="width: 14px; height: 14px; color: var(--color-primary-600);"></i>
            <select id="billDetailLangSelect" class="filter-select" style="border: none; padding: 3px 4px; font-size: 0.8rem; font-weight: 700; background: transparent; cursor: pointer;" title="Switch invoice language">
              <option value="en" ${currentLang === 'en' ? 'selected' : ''}>English</option>
              <option value="ta" ${currentLang === 'ta' ? 'selected' : ''}>தமிழ் (Tamil)</option>
            </select>
          </div>
          <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
            <i data-lucide="x" style="width: 18px; height: 18px;"></i>
          </button>
        </div>
      </div>

      <div class="modal-body" id="billPaperWrapper" style="background: #f1f5f9; padding: 20px; overflow-y: auto; flex: 1 1 auto; min-height: 0;">
        ${renderBillDocumentHTML(bill, currentLang, org, billCfg, orgLogoData)}
      </div>

      <div class="modal-footer" style="justify-content: space-between; flex-wrap: wrap; gap: 8px; flex-shrink: 0;">
        <div style="display: flex; gap: 8px; align-items: center;">
          <a href="#orders" class="btn btn-outline btn-sm">
            <i data-lucide="arrow-left" style="width: 14px; height: 14px;"></i>
            <span>View Original Order</span>
          </a>
          ${(() => {
            const delCheck = canDeleteBill(bill);
            return delCheck.canDelete ? `
              <button id="detailDeleteBillBtn" type="button" class="btn btn-outline btn-sm" style="color: #dc2626; border-color: #fecdd3;" title="Delete bill and unlock order for editing">
                <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                <span>Delete Bill</span>
              </button>
            ` : '';
          })()}
        </div>

        <div style="display: flex; gap: 8px; align-items: center;">
          <!-- Save as Image (PNG to Local) Button -->
          <button id="saveAsImageBtn" type="button" class="btn btn-outline btn-sm" title="Save invoice PNG image to your computer">
            <i data-lucide="image" style="width: 14px; height: 14px;"></i>
            <span>Save as Image</span>
          </button>

          <!-- Open Google Drive Folder Link -->
          <a href="${GOOGLE_DRIVE_FOLDER_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" style="color: #0284c7; border-color: #bae6fd;" title="Open Google Drive folder">
            <i data-lucide="folder-up" style="width: 14px; height: 14px;"></i>
            <span>Drive Folder</span>
          </a>

          <!-- Print Bill Button -->
          <button id="printBillBtn" type="button" class="btn btn-outline btn-sm" title="Print Tax Invoice">
            <i data-lucide="printer" style="width: 14px; height: 14px;"></i>
            <span>Print Bill</span>
          </button>

          <!-- Edit Bill Button (available only until fully paid) -->
          ${(bill.balance || 0) > 0 ? `
            <button id="detailEditBillBtn" type="button" class="btn btn-primary btn-sm" title="Edit Amount Paid">
              <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
              <span>Edit Bill</span>
            </button>
          ` : `
            <button class="btn btn-outline btn-sm" disabled title="Bill is fully paid and cannot be edited">
              <span>Fully Paid</span>
            </button>
          `}
        </div>
      </div>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  modal.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('active'));
  });

  // Live language switching & persistence
  const langSelect = modal.querySelector('#billDetailLangSelect');
  if (langSelect) {
    langSelect.addEventListener('change', (e) => {
      const newLang = e.target.value;
      bill.language = newLang;
      updateItem('bills', b => b.id === bill.id, { language: newLang });
      const docWrapper = modal.querySelector('#billPaperWrapper');
      if (docWrapper) {
        docWrapper.innerHTML = renderBillDocumentHTML(bill, newLang, org, billCfg, orgLogoData);
      }
      showToast(newLang === 'ta' ? 'பில் தமிழ் மொழிக்கு மாற்றப்பட்டது' : 'Bill switched to English');
      renderTableRows(container, session, orgLogoData);
    });
  }

  // Print Action – print only the actual generated bill document
  modal.querySelector('#printBillBtn').addEventListener('click', () => {
    const docElement = modal.querySelector('#printableBillDocument');
    printDocumentOnly(docElement);
  });

  // Save as Image (PNG) directly to local device
  modal.querySelector('#saveAsImageBtn').addEventListener('click', async () => {
    const exportBtn = modal.querySelector('#saveAsImageBtn');
    exportBtn.disabled = true;
    exportBtn.innerHTML = '<i data-lucide="loader" style="width:14px;height:14px;"></i> <span>Saving PNG...</span>';

    try {
      const docElement = modal.querySelector('#printableBillDocument');
      if (!window.html2canvas) {
        throw new Error('html2canvas library is loading. Please try again.');
      }

      const canvas = await window.html2canvas(docElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const dataUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = dataUrl;
      downloadLink.download = `${bill.id}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      showToast(`Invoice ${bill.id}.png saved to your computer!`);
    } catch (err) {
      console.error('Image export failed:', err);
      showToast('Image export failed: ' + err.message, 'error');
    } finally {
      exportBtn.disabled = false;
      exportBtn.innerHTML = '<i data-lucide="image" style="width: 14px; height: 14px;"></i> <span>Save as Image</span>';
      if (window.lucide) window.lucide.createIcons();
    }
  });

  // Edit Bill from detail view
  const editBtn = modal.querySelector('#detailEditBillBtn');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      modal.classList.remove('active');
      openEditBillModal(container, bill.id, session, orgLogoData);
    });
  }

  // Delete Bill from detail view
  const delBtn = modal.querySelector('#detailDeleteBillBtn');
  if (delBtn) {
    delBtn.addEventListener('click', () => {
      if (confirm(`Are you sure you want to delete bill ${bill.id}? This will unlink order ${bill.orderId || ''} so it can be edited again.`)) {
        const res = deleteBillAndUnlockOrder(bill.id, session);
        if (res.success) {
          showToast(res.message);
          modal.classList.remove('active');
          renderTableRows(container, session, orgLogoData);
        } else {
          showToast(res.message, 'error');
        }
      }
    });
  }
}

/**
 * Open Edit Bill Modal:
 * Admin/Staff can edit the bill (amount paid) until the full amount is paid.
 * Also allows deleting the bill (within 24 hrs of full payment or if unpaid/partial)
 * to allow the associated order to be edited again.
 */
function openEditBillModal(container, billId, session, orgLogoData) {
  const modal = container.querySelector('#billModal');
  const bills = getAll('bills');
  const bill = bills.find(b => b.id === billId);
  if (!bill) return;

  if ((bill.balance || 0) <= 0) {
    showToast(`Bill ${bill.id} is fully paid and cannot be edited.`, 'info');
    return;
  }

  const deleteCheck = canDeleteBill(bill);
  const catalogProducts = getAll('products');
  const editItems = JSON.parse(JSON.stringify(bill.items || [])).map(it => {
    const prod = catalogProducts.find(p => p.id === it.productId || p.name === it.name);
    const actualPrice = prod ? Number(prod.price) : (Number(it.price) || 0);
    const price = it.price !== undefined && it.price !== null ? Number(it.price) : actualPrice;
    const qty = Number(it.qty) || 1;
    const amount = it.amount !== undefined && it.amount !== null ? Number(it.amount) : (qty * price);
    return {
      ...it,
      actualPrice,
      price,
      qty,
      amount
    };
  });

  function getEditItemsTotal() {
    if (editItems.length === 0) return Number(bill.amount) || 0;
    return editItems.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
  }

  const initialTotal = getEditItemsTotal();

  modal.innerHTML = `
    <div class="modal-box modal-lg" style="max-width: 820px; display: flex; flex-direction: column; max-height: calc(100vh - 48px);">
      <div class="modal-header">
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <h3 style="margin: 0;">Edit Bill — ${bill.id}</h3>
            <span class="badge ${bill.status === 'Paid' ? 'badge-paid' : (bill.status === 'Partially paid' ? 'badge-partially-paid' : 'badge-unpaid')}">
              ${bill.status}
            </span>
          </div>
          <p style="font-size: 0.78rem; color: var(--color-text-muted); margin: 0;">
            Customer: <strong>${bill.customer}</strong> • Ref Order: <strong>${bill.orderId || '—'}</strong>
          </p>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button type="button" id="headerSaveBillBtn" class="btn btn-primary btn-sm" style="display: flex; align-items: center; gap: 5px;">
            <i data-lucide="save" style="width: 14px; height: 14px;"></i>
            <span>Save Bill</span>
          </button>
          <button type="button" class="btn btn-ghost btn-icon modal-close-btn" title="Close">
            <i data-lucide="x" style="width: 18px; height: 18px;"></i>
          </button>
        </div>
      </div>

      <form id="editBillForm" style="display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden;">
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 18px; overflow-y: auto; flex: 1 1 auto; min-height: 0;">
          <!-- Financial Overview Cards -->
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px;">
            <div>
              <span style="font-size: 0.72rem; font-weight: 700; color: var(--color-text-muted); text-transform: uppercase;">Total Invoiced</span>
              <div id="editBillTotalDisplay" style="font-size: 1.25rem; font-weight: 800; color: var(--color-text-main); margin-top: 2px;">${formatCurrency(initialTotal)}</div>
              <span style="font-size: 0.72rem; color: var(--color-text-muted);">Sum of line items</span>
            </div>
            <div>
              <span style="font-size: 0.72rem; font-weight: 700; color: #059669; text-transform: uppercase;">Current Paid</span>
              <div style="font-size: 1.25rem; font-weight: 800; color: #059669; margin-top: 2px;">${formatCurrency(bill.paidAmount || 0)}</div>
              <span style="font-size: 0.72rem; color: #059669;">Recorded so far</span>
            </div>
            <div>
              <span style="font-size: 0.72rem; font-weight: 700; color: #d97706; text-transform: uppercase;">Remaining Due</span>
              <div id="editBillDueDisplay" style="font-size: 1.25rem; font-weight: 800; color: ${(initialTotal - (bill.paidAmount || 0)) > 0 ? '#d97706' : '#059669'}; margin-top: 2px;">
                ${formatCurrency(Math.max(0, initialTotal - (bill.paidAmount || 0)))}
              </div>
              <span style="font-size: 0.72rem; color: #d97706;">Balance</span>
            </div>
          </div>

          <!-- Line Item Single Amounts Editor (Unpaid / Partially Paid Bills) -->
          ${editItems.length > 0 ? `
            <div style="background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 16px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid var(--color-border-subtle); padding-bottom: 6px;">
                <h4 style="font-size: 0.92rem; font-weight: 700; color: var(--color-text-main); margin: 0;">
                  Bill Line Items (Edit Single Amounts)
                </h4>
                <span style="font-size: 0.74rem; color: var(--color-text-muted);">Defaults to item's actual price • Edit unit price or single amount if needed</span>
              </div>
              <div class="table-responsive">
                <table class="data-table" style="font-size: 0.82rem;">
                  <thead>
                    <tr>
                      <th>PRODUCT / SERVICE</th>
                      <th style="width: 90px; text-align: center;">QTY</th>
                      <th style="width: 135px;">UNIT PRICE (₹)</th>
                      <th style="width: 145px; text-align: right;">AMOUNT (₹)</th>
                    </tr>
                  </thead>
                  <tbody id="editBillItemsBody">
                    ${editItems.map((it, idx) => `
                      <tr>
                        <td>
                          <div style="font-weight: 600; color: var(--color-text-main);">${it.name}</div>
                          ${it.name_ta ? `<div style="font-size: 0.72rem; color: #0284c7; font-family: var(--font-tamil);">${it.name_ta}</div>` : ''}
                          <div style="font-size: 0.72rem; color: var(--color-text-muted); display: flex; align-items: center; gap: 6px; margin-top: 2px;">
                            <span>Actual price: ${formatCurrency(it.actualPrice)}</span>
                            <button type="button" class="bill-item-reset-price-btn" data-idx="${idx}" title="Reset to item's actual price" style="border: none; background: #f1f5f9; color: #334155; font-size: 0.68rem; font-weight: 600; padding: 1px 6px; border-radius: 4px; cursor: pointer;">Reset</button>
                          </div>
                        </td>
                        <td style="text-align: center; font-weight: 600;">
                          ${it.qty} <span style="font-size: 0.72rem; color: var(--color-text-muted);">${it.unit || ''}</span>
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            class="form-input bill-item-price-input"
                            data-idx="${idx}"
                            value="${it.price}"
                            style="padding: 6px 8px;"
                          />
                        </td>
                        <td style="text-align: right;">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            class="form-input bill-item-amount-input"
                            data-idx="${idx}"
                            value="${it.amount}"
                            style="padding: 6px 8px; text-align: right; font-weight: 700;"
                          />
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}

          <!-- Edit Bill Section -->
          <div style="background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 18px;">
            <h4 style="font-size: 0.92rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 12px; border-bottom: 1px solid var(--color-border-subtle); padding-bottom: 6px;">
              Update Bill Details
            </h4>

            <div class="form-row-2" style="margin-bottom: 14px;">
              <div class="form-group">
                <label class="form-label" for="editBillPaidInput">
                  Amount Paid (₹) <span class="required">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="${initialTotal}"
                  id="editBillPaidInput"
                  class="form-input"
                  required
                  value="${bill.paidAmount || 0}"
                />
                <span id="editBillPaidMaxHint" class="form-hint">Enter updated total amount paid (0 to ${formatCurrency(initialTotal)}).</span>
              </div>

              <div class="form-group">
                <label class="form-label" for="editBillLangSelect" style="display: flex; align-items: center; gap: 6px;">
                  <i data-lucide="globe" style="width: 14px; height: 14px; color: var(--color-primary-600);"></i>
                  <span>Bill Language / பில் மொழி</span>
                </label>
                <select id="editBillLangSelect" class="form-select">
                  <option value="en" ${bill.language !== 'ta' ? 'selected' : ''}>English (Standard)</option>
                  <option value="ta" ${bill.language === 'ta' ? 'selected' : ''}>தமிழ் (Tamil Invoice)</option>
                </select>
                <span class="form-hint">Language saved with this bill.</span>
              </div>
            </div>

            <!-- Live updated calculations preview -->
            <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: var(--radius-sm); padding: 12px 14px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; font-size: 0.85rem;">
              <div>
                <span style="color: var(--color-text-secondary);">Updated Balance: </span>
                <strong id="liveEditBalance" style="color: #d97706;">${formatCurrency(Math.max(0, initialTotal - (bill.paidAmount || 0)))}</strong>
              </div>
              <div>
                <span style="color: var(--color-text-secondary);">Updated Status: </span>
                <span id="liveEditStatusBadge" class="badge ${bill.status === 'Paid' ? 'badge-paid' : (bill.status === 'Partially paid' ? 'badge-partially-paid' : 'badge-unpaid')}">${bill.status}</span>
              </div>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label" for="editBillNotesInput">Invoice / Payment Notes</label>
                <textarea
                  id="editBillNotesInput"
                  class="form-textarea"
                  style="min-height: 60px;"
                  placeholder="Payment reference, mode of transfer, cashier remarks..."
                >${bill.notes || ''}</textarea>
              </div>
              <div class="form-group">
                <label class="form-label" for="editBillNotesTaInput" style="display: flex; align-items: center; gap: 6px;">
                  <span>குறிப்புகள் (Notes in Tamil)</span>
                  <span class="badge tamil-badge" style="font-size: 0.65rem;">விருப்பத்தேர்வு / Optional</span>
                </label>
                <textarea
                  id="editBillNotesTaInput"
                  class="form-textarea"
                  style="min-height: 60px;"
                  placeholder="விலைப்பட்டியல் குறிப்புகள் தமிழில் உள்ளிடவும்..."
                >${bill.notes_ta || ''}</textarea>
              </div>
            </div>
          </div>

          <!-- Delete Bill Option (Unlocks Order) -->
          <div style="background: #fff1f2; border: 1px solid #fecdd3; border-radius: var(--radius-md); padding: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
            <div>
              <div style="font-weight: 700; color: #9f1239; font-size: 0.88rem;">Delete Bill</div>
              <p style="font-size: 0.78rem; color: #be123c; margin: 2px 0 0;">
                Deleting this bill will unlock Order <strong>${bill.orderId || ''}</strong> so it can be edited again.
                ${deleteCheck.canDelete && deleteCheck.hoursLeft ? `(Allowed within 24h of full payment: ${deleteCheck.hoursLeft}h remaining)` : ''}
              </p>
            </div>
            ${deleteCheck.canDelete ? `
              <button type="button" id="editModalDeleteBillBtn" class="btn btn-sm" style="background: #dc2626; color: #ffffff; border: none;">
                <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                <span>Delete Bill</span>
              </button>
            ` : `
              <span style="font-size: 0.76rem; color: #9f1239; font-style: italic;">Cannot delete: > 24 hours since full payment</span>
            `}
          </div>
        </div>

        <div class="modal-footer" style="flex-shrink: 0;">
          <button type="button" class="btn btn-outline modal-close-btn">Cancel</button>
          <button type="submit" id="saveBillBtn" class="btn btn-primary" style="display: flex; align-items: center; gap: 6px;">
            <i data-lucide="save" style="width: 15px; height: 15px;"></i>
            <span>Save Bill</span>
          </button>
        </div>
      </form>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  const headerSaveBill = modal.querySelector('#headerSaveBillBtn');
  if (headerSaveBill) {
    headerSaveBill.addEventListener('click', () => {
      const submitBtn = modal.querySelector('#saveBillBtn');
      if (submitBtn) submitBtn.click();
    });
  }

  modal.querySelectorAll('.modal-close-btn').forEach(b => {
    b.addEventListener('click', () => modal.classList.remove('active'));
  });

  const paidInput = modal.querySelector('#editBillPaidInput');
  const paidMaxHint = modal.querySelector('#editBillPaidMaxHint');
  const totalDisplayEl = modal.querySelector('#editBillTotalDisplay');
  const dueDisplayEl = modal.querySelector('#editBillDueDisplay');
  const liveBalanceEl = modal.querySelector('#liveEditBalance');
  const liveStatusBadge = modal.querySelector('#liveEditStatusBadge');

  function recalculateEditBillSummary() {
    const currentTotal = getEditItemsTotal();
    if (totalDisplayEl) totalDisplayEl.textContent = formatCurrency(currentTotal);
    paidInput.max = currentTotal;
    if (paidMaxHint) paidMaxHint.textContent = `Enter updated total amount paid (0 to ${formatCurrency(currentTotal)}).`;

    let val = parseFloat(paidInput.value);
    if (isNaN(val) || val < 0) val = 0;
    if (val > currentTotal) val = currentTotal;

    const newBal = Math.max(0, currentTotal - val);
    if (dueDisplayEl) {
      dueDisplayEl.textContent = formatCurrency(newBal);
      dueDisplayEl.style.color = newBal > 0 ? '#d97706' : '#059669';
    }
    liveBalanceEl.textContent = formatCurrency(newBal);
    liveBalanceEl.style.color = newBal > 0 ? '#d97706' : '#059669';

    let newStat = 'Unpaid';
    let badgeClass = 'badge-unpaid';
    if (newBal === 0) {
      newStat = 'Paid';
      badgeClass = 'badge-paid';
    } else if (val > 0) {
      newStat = 'Partially paid';
      badgeClass = 'badge-partially-paid';
    }

    liveStatusBadge.textContent = newStat;
    liveStatusBadge.className = `badge ${badgeClass}`;
    return { currentTotal, val, newBal, newStat };
  }

  // Bind line-item price & single-amount edits
  modal.querySelectorAll('.bill-item-price-input').forEach(inp => {
    inp.addEventListener('input', (e) => {
      const idx = Number(e.target.dataset.idx);
      const price = parseFloat(e.target.value) || 0;
      editItems[idx].price = price;
      editItems[idx].amount = (Number(editItems[idx].qty) || 0) * price;
      const amtInp = modal.querySelector(`.bill-item-amount-input[data-idx="${idx}"]`);
      if (amtInp) amtInp.value = editItems[idx].amount;
      recalculateEditBillSummary();
    });
  });

  modal.querySelectorAll('.bill-item-amount-input').forEach(inp => {
    inp.addEventListener('input', (e) => {
      const idx = Number(e.target.dataset.idx);
      editItems[idx].amount = parseFloat(e.target.value) || 0;
      recalculateEditBillSummary();
    });
  });

  modal.querySelectorAll('.bill-item-reset-price-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      const actual = Number(editItems[idx].actualPrice) || 0;
      editItems[idx].price = actual;
      editItems[idx].amount = (Number(editItems[idx].qty) || 0) * actual;
      const priceInp = modal.querySelector(`.bill-item-price-input[data-idx="${idx}"]`);
      const amtInp = modal.querySelector(`.bill-item-amount-input[data-idx="${idx}"]`);
      if (priceInp) priceInp.value = actual;
      if (amtInp) amtInp.value = editItems[idx].amount;
      recalculateEditBillSummary();
    });
  });

  paidInput.addEventListener('input', recalculateEditBillSummary);

  // Delete bill from edit modal
  const delBtn = modal.querySelector('#editModalDeleteBillBtn');
  if (delBtn) {
    delBtn.addEventListener('click', () => {
      if (confirm(`Are you sure you want to delete bill ${bill.id}? This will unlink order ${bill.orderId || ''} and make the order editable again.`)) {
        const res = deleteBillAndUnlockOrder(bill.id, session);
        if (res.success) {
          showToast(res.message);
          modal.classList.remove('active');
          renderTableRows(container, session, orgLogoData);
        } else {
          showToast(res.message, 'error');
        }
      }
    });
  }

  // Submit edit form
  const form = modal.querySelector('#editBillForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const currentTotal = getEditItemsTotal();
    let newPaid = parseFloat(paidInput.value);
    if (isNaN(newPaid) || newPaid < 0) newPaid = 0;
    if (newPaid > currentTotal) {
      showToast(`Amount paid cannot exceed total bill amount (${formatCurrency(currentTotal)})`, 'error');
      return;
    }

    const sanitizedItems = editItems.map(({ actualPrice, ...rest }) => rest);
    const newBalance = Math.max(0, currentTotal - newPaid);
    let newStatus = 'Unpaid';
    if (newBalance === 0) {
      newStatus = 'Paid';
    } else if (newPaid > 0) {
      newStatus = 'Partially paid';
    }

    const newNotes = modal.querySelector('#editBillNotesInput').value.trim();
    const newNotesTa = modal.querySelector('#editBillNotesTaInput')?.value.trim() || '';
    const newLanguage = modal.querySelector('#editBillLangSelect')?.value || bill.language || 'en';

    let fullPaymentTimestamp = bill.fullPaymentTimestamp;
    if (newStatus === 'Paid' && bill.status !== 'Paid') {
      fullPaymentTimestamp = Date.now();
    }

    // Update bill
    updateItem('bills', b => b.id === bill.id, {
      items: sanitizedItems,
      amount: currentTotal,
      paidAmount: newPaid,
      balance: newBalance,
      status: newStatus,
      notes: newNotes,
      notes_ta: newNotesTa,
      language: newLanguage,
      fullPaymentTimestamp,
      lastUpdated: new Date().toISOString()
    });

    logActivity(
      `Bill ${bill.id} updated: Total ${formatCurrency(currentTotal)}, Paid ${formatCurrency(newPaid)} (${newStatus}) by ${session.name}`,
      newStatus === 'Paid' ? 'green' : 'blue',
      bill.id,
      session.name
    );

    showToast(`Bill ${bill.id} updated successfully!`);
    modal.classList.remove('active');
    renderTableRows(container, session, orgLogoData);
  });
}

export { renderBillsModule, deleteBillAndUnlockOrder, canDeleteBill, renderBillDocumentHTML, printDocumentOnly };
