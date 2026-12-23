// modules/bill-customization.js – Bill Customization & Real-time Live Bill Preview for Phase 2

import { getSettings, saveSettings } from '../js/mock-data.js';
import { getMediaAsset } from '../js/idb-storage.js';
import { showToast, formatCurrency } from '../js/utils/ui.js';
import { getDriveWebhookUrl, setDriveWebhookUrl, GOOGLE_DRIVE_FOLDER_URL } from '../js/drive-service.js';

const LOGO_STORAGE_KEY = 'org_logo_current';

async function renderBillCustomizationModule(container) {
  const billCfg = getSettings('bill');
  const orgCfg = getSettings('org');
  let currentLogo = await getMediaAsset(LOGO_STORAGE_KEY) || orgCfg.logo || 'assets/logo.svg';

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 24px;">
      <!-- Page Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Bill Customization</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Configure invoice numbering, table column headers, currency, paper dimensions, and signature blocks with live visual feedback.
          </p>
        </div>
        <div style="display: flex; gap: 10px;">
          <button id="resetBillCfgBtn" type="button" class="btn btn-outline">
            <i data-lucide="rotate-ccw" style="width: 15px; height: 15px;"></i>
            <span>Reset Defaults</span>
          </button>
          <button id="saveBillCfgBtn" type="button" class="btn btn-primary">
            <i data-lucide="check" style="width: 15px; height: 15px;"></i>
            <span>Save Configuration</span>
          </button>
        </div>
      </div>

      <!-- Two-Column Layout: Controls on Left (50%), Live Bill Paper Preview on Right (50%) -->
      <div style="display: grid; grid-template-columns: 1.1fr 1fr; gap: 24px;" id="billCustomizationGrid">
        <!-- Settings Form Sections -->
        <div style="display: flex; flex-direction: column; gap: 20px;">

          <!-- A. Numbering & Format -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>A. Bill Numbering & Format</h3>
                <p>Sequence generators, regional currency, and target print layout</p>
              </div>
            </div>
            <div class="card-body">
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgBillPrefix">1. Bill Number Prefix</label>
                  <input type="text" id="cfgBillPrefix" class="form-input" value="${billCfg.billPrefix || 'NS-'}" placeholder="e.g. NS-" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgNextBillSeq">2. Next Sequence Number</label>
                  <input type="number" id="cfgNextBillSeq" class="form-input" value="${billCfg.nextBillSeq || 109}" />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgOrderPrefix">3. Order Number Prefix</label>
                  <input type="text" id="cfgOrderPrefix" class="form-input" value="${billCfg.orderPrefix || 'ORD-'}" placeholder="e.g. ORD-" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgNextOrderSeq">4. Next Order Number</label>
                  <input type="number" id="cfgNextOrderSeq" class="form-input" value="${billCfg.nextOrderSeq || 8}" />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgCurrency">5. Currency</label>
                  <select id="cfgCurrency" class="form-select">
                    <option value="INR" ${billCfg.currency === 'INR' ? 'selected' : ''}>INR — Indian Rupee (₹)</option>
                    <option value="USD" ${billCfg.currency === 'USD' ? 'selected' : ''}>USD — US Dollar ($)</option>
                    <option value="EUR" ${billCfg.currency === 'EUR' ? 'selected' : ''}>EUR — Euro (€)</option>
                    <option value="GBP" ${billCfg.currency === 'GBP' ? 'selected' : ''}>GBP — British Pound (£)</option>
                    <option value="AED" ${billCfg.currency === 'AED' ? 'selected' : ''}>AED — UAE Dirham</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgPaperSize">6. Paper Size</label>
                  <select id="cfgPaperSize" class="form-select">
                    <option value="A4" ${billCfg.paperSize === 'A4' ? 'selected' : ''}>A4 (Standard Full Sheet)</option>
                    <option value="A5" ${billCfg.paperSize === 'A5' ? 'selected' : ''}>A5 (Compact Half Sheet)</option>
                    <option value="Letter" ${billCfg.paperSize === 'Letter' ? 'selected' : ''}>US Letter</option>
                    <option value="Thermal" ${billCfg.paperSize === 'Thermal' ? 'selected' : ''}>Thermal POS Receipt (80mm)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <!-- B. Custom Table Column Labels -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>B. Custom Table Column Labels</h3>
                <p>Rename itemized table headings in English & optional Tamil</p>
              </div>
            </div>
            <div class="card-body">
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgColProduct">7. Product Column Header (English)</label>
                  <input type="text" id="cfgColProduct" class="form-input" value="${billCfg.colProductLabel || 'Product / Service'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgColProductTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>பொருள் தலைப்பு (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <input type="text" id="cfgColProductTa" class="form-input" value="${billCfg.colProductLabel_ta || ''}" placeholder="பொருள் / சேவை" />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgColQty">8. Quantity Column Header (English)</label>
                  <input type="text" id="cfgColQty" class="form-input" value="${billCfg.colQtyLabel || 'Quantity'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgColQtyTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>அளவு தலைப்பு (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <input type="text" id="cfgColQtyTa" class="form-input" value="${billCfg.colQtyLabel_ta || ''}" placeholder="அளவு" />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgColPrice">9. Price per Unit Header (English)</label>
                  <input type="text" id="cfgColPrice" class="form-input" value="${billCfg.colPriceLabel || 'Price per unit'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgColPriceTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>விலை தலைப்பு (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <input type="text" id="cfgColPriceTa" class="form-input" value="${billCfg.colPriceLabel_ta || ''}" placeholder="விலை" />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgColTotal">10. Total Column Header (English)</label>
                  <input type="text" id="cfgColTotal" class="form-input" value="${billCfg.colTotalLabel || 'Amount'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgColTotalTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>தொகை தலைப்பு (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <input type="text" id="cfgColTotalTa" class="form-input" value="${billCfg.colTotalLabel_ta || ''}" placeholder="தொகை" />
                </div>
              </div>
            </div>
          </div>

          <!-- C. Display Preferences -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>C. Display Preferences</h3>
                <p>Toggle optional brand badges and social links</p>
              </div>
            </div>
            <div class="card-body">
              <div style="display: flex; flex-direction: column; gap: 14px;">
                <label class="checkbox-custom-label">
                  <input type="checkbox" id="cfgShowTagline" ${billCfg.showTagline ? 'checked' : ''} />
                  <span>11. Show Tagline in Bill Header</span>
                </label>
                <label class="checkbox-custom-label">
                  <input type="checkbox" id="cfgShowSocial" ${billCfg.showSocialHandles ? 'checked' : ''} />
                  <span>12. Show Social Media Handles in Footer</span>
                </label>
              </div>
            </div>
          </div>

          <!-- D & E. Notes & Footer Message -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>D & E. Default Notes & Footer</h3>
                <p>Legal terms, bank details, and customer appreciation note</p>
              </div>
            </div>
            <div class="card-body">
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgDefaultNotes">13. Default Bill Notes (English)</label>
                  <textarea id="cfgDefaultNotes" class="form-textarea" placeholder="Payment terms, bank details, return policy...">${billCfg.defaultNotes || ''}</textarea>
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgDefaultNotesTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>இயல்புநிலை குறிப்புகள் (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <textarea id="cfgDefaultNotesTa" class="form-textarea" placeholder="15 நாட்களுக்குள் பணம் செலுத்தப்பட வேண்டும்...">${billCfg.defaultNotes_ta || ''}</textarea>
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgFooterMessage">14. Footer Message (English)</label>
                  <input type="text" id="cfgFooterMessage" class="form-input" value="${billCfg.footerMessage || 'Thank you for your business!'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgFooterMessageTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>அடிக்குறிப்பு செய்தி (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <input type="text" id="cfgFooterMessageTa" class="form-input" value="${billCfg.footerMessage_ta || ''}" placeholder="தங்கள் வணிகத்திற்கு நன்றி!" />
                </div>
              </div>
            </div>
          </div>

          <!-- F. Official & Signature Details -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>F. Official / Signature Details</h3>
                <p>Authorized personnel declaration and signature lines</p>
              </div>
            </div>
            <div class="card-body">
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgOfficialName">15. Official Name</label>
                  <input type="text" id="cfgOfficialName" class="form-input" value="${billCfg.officialName || 'Alex Morgan'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgOfficialContact">16. Official Contact</label>
                  <input type="text" id="cfgOfficialContact" class="form-input" value="${billCfg.officialContact || '+91 98765 40000'}" />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="cfgGpayNumber" style="display: flex; align-items: center; gap: 6px;">
                  <span>GPay / UPI Number</span>
                  <span class="badge" style="font-size: 0.65rem; background: #f1f5f9; color: #475569;">Optional</span>
                </label>
                <input type="text" id="cfgGpayNumber" class="form-input" value="${billCfg.gpayNumber || ''}" placeholder="e.g. +91 98765 43210 or business@okicici" />
                <span class="form-hint">Displayed on invoices only when entered.</span>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgAuthSigLabel">17. Official Signature Label (English)</label>
                  <input type="text" id="cfgAuthSigLabel" class="form-input" value="${billCfg.officialSignatureLabel || 'Authorized Signature'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgAuthSigLabelTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>அங்கீகரிக்கப்பட்ட கையொப்பம் (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <input type="text" id="cfgAuthSigLabelTa" class="form-input" value="${billCfg.officialSignatureLabel_ta || ''}" placeholder="அங்கீகரிக்கப்பட்ட கையொப்பம்" />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="cfgCustSigLabel">18. Customer Signature Label (English)</label>
                  <input type="text" id="cfgCustSigLabel" class="form-input" value="${billCfg.customerSignatureLabel || 'Customer Signature'}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="cfgCustSigLabelTa" style="display: flex; align-items: center; gap: 6px;">
                    <span>வாடிக்கையாளர் கையொப்பம் (Tamil)</span>
                    <span class="badge tamil-badge" style="font-size: 0.65rem;">Optional</span>
                  </label>
                  <input type="text" id="cfgCustSigLabelTa" class="form-input" value="${billCfg.customerSignatureLabel_ta || ''}" placeholder="வாடிக்கையாளர் கையொப்பம்" />
                </div>
              </div>
            </div>
          </div>

          <!-- G. Google Drive Bill Image Storage -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>G. Google Drive Bill Image Storage</h3>
                <p>Automatic upload of converted invoice images directly to your Drive folder</p>
              </div>
            </div>
            <div class="card-body">
              <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: var(--radius-md); padding: 12px 14px; margin-bottom: 14px; font-size: 0.82rem; color: #0369a1;">
                <div style="font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                  <i data-lucide="folder-check" style="width: 16px; height: 16px;"></i>
                  <span>Target Google Drive Folder:</span>
                </div>
                <a href="${GOOGLE_DRIVE_FOLDER_URL}" target="_blank" rel="noopener noreferrer" style="color: #0284c7; text-decoration: underline; font-weight: 600; word-break: break-all;">
                  ${GOOGLE_DRIVE_FOLDER_URL}
                </a>
              </div>

              <div class="form-group">
                <label class="form-label" for="cfgDriveWebhookUrl" style="display: flex; align-items: center; justify-content: space-between;">
                  <span>Google Apps Script Webhook URL (Direct Auto-Upload)</span>
                  <span id="webhookStatusBadge" class="badge ${getDriveWebhookUrl() ? 'badge-paid' : 'badge-pending'}">${getDriveWebhookUrl() ? 'Connected' : 'Setup Needed'}</span>
                </label>
                <div style="display: flex; gap: 8px;">
                  <input
                    type="url"
                    id="cfgDriveWebhookUrl"
                    class="form-input"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value="${getDriveWebhookUrl()}"
                    style="flex: 1;"
                  />
                  <button type="button" id="saveWebhookBtn" class="btn btn-outline btn-sm">
                    Save Webhook
                  </button>
                </div>
                <span class="form-hint">
                  Deploy <code>google_drive_uploader.gs</code> as a Web App to enable direct silent uploads into this Google Drive folder without file prompts.
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Live Bill Preview Column -->
        <div style="display: flex; flex-direction: column; gap: 14px;">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
            <div>
              <h3 style="font-size: 1.1rem; font-weight: 700; color: var(--color-text-main);">Live Bill Simulation</h3>
              <p style="font-size: 0.8rem; color: var(--color-text-secondary);">Real-time rendering with sample customer and itemized products</p>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <select id="billCfgPreviewLangSelect" class="filter-select" style="padding: 4px 8px; font-size: 0.8rem; font-weight: 600;" title="Toggle simulation language">
                <option value="en">Preview: English</option>
                <option value="ta">Preview: தமிழ் (Tamil)</option>
              </select>
              <span class="badge badge-paid" id="previewPaperBadge">Format: ${billCfg.paperSize || 'A4'}</span>
            </div>
          </div>

          <!-- Rendered Paper Simulation -->
          <div id="liveBillPaper" class="bill-paper ${billCfg.paperSize === 'A5' ? 'paper-a5' : (billCfg.paperSize === 'Thermal' ? 'paper-thermal' : '')}">
            <!-- Dynamic Content populated via updateBillPreview() -->
          </div>
        </div>
      </div>
    </div>
  `;

  attachBillCustomizationListeners(container, orgCfg, currentLogo);
  if (window.lucide) window.lucide.createIcons();
}

function attachBillCustomizationListeners(container, orgCfg, logoData) {
  // Elements
  const billPrefixInput = container.querySelector('#cfgBillPrefix');
  const nextBillSeqInput = container.querySelector('#cfgNextBillSeq');
  const orderPrefixInput = container.querySelector('#cfgOrderPrefix');
  const nextOrderSeqInput = container.querySelector('#cfgNextOrderSeq');
  const currencySelect = container.querySelector('#cfgCurrency');
  const paperSizeSelect = container.querySelector('#cfgPaperSize');

  const colProductInput = container.querySelector('#cfgColProduct');
  const colProductTaInput = container.querySelector('#cfgColProductTa');
  const colQtyInput = container.querySelector('#cfgColQty');
  const colQtyTaInput = container.querySelector('#cfgColQtyTa');
  const colPriceInput = container.querySelector('#cfgColPrice');
  const colPriceTaInput = container.querySelector('#cfgColPriceTa');
  const colTotalInput = container.querySelector('#cfgColTotal');
  const colTotalTaInput = container.querySelector('#cfgColTotalTa');

  const showTaglineCheckbox = container.querySelector('#cfgShowTagline');
  const showSocialCheckbox = container.querySelector('#cfgShowSocial');

  const defaultNotesInput = container.querySelector('#cfgDefaultNotes');
  const defaultNotesTaInput = container.querySelector('#cfgDefaultNotesTa');
  const footerMessageInput = container.querySelector('#cfgFooterMessage');
  const footerMessageTaInput = container.querySelector('#cfgFooterMessageTa');

  const officialNameInput = container.querySelector('#cfgOfficialName');
  const officialContactInput = container.querySelector('#cfgOfficialContact');
  const gpayNumberInput = container.querySelector('#cfgGpayNumber');
  const authSigLabelInput = container.querySelector('#cfgAuthSigLabel');
  const authSigLabelTaInput = container.querySelector('#cfgAuthSigLabelTa');
  const custSigLabelInput = container.querySelector('#cfgCustSigLabel');
  const custSigLabelTaInput = container.querySelector('#cfgCustSigLabelTa');

  const previewLangSelect = container.querySelector('#billCfgPreviewLangSelect');
  const paperContainer = container.querySelector('#liveBillPaper');
  const paperBadge = container.querySelector('#previewPaperBadge');

  function updateBillPreview() {
    const cur = currencySelect.value;
    const paper = paperSizeSelect.value;
    const isTa = previewLangSelect && previewLangSelect.value === 'ta';
    paperBadge.textContent = `Format: ${paper}`;

    // Adjust paper class
    paperContainer.className = 'bill-paper';
    if (paper === 'A5') paperContainer.classList.add('paper-a5');
    if (paper === 'Thermal') paperContainer.classList.add('paper-thermal');
    if (isTa) paperContainer.classList.add('lang-ta');

    const billNo = `${billPrefixInput.value.trim() || 'NS-'}${String(nextBillSeqInput.value || 109).padStart(4, '0')}`;
    const orderNo = `${orderPrefixInput.value.trim() || 'ORD-'}${String(nextOrderSeqInput.value || 8).padStart(4, '0')}`;

    const orgName = isTa ? (orgCfg.name_ta || orgCfg.name || 'Northstar Studio') : (orgCfg.name || 'Northstar Studio');
    const orgTagline = isTa ? (orgCfg.tagline_ta || orgCfg.tagline || '') : (orgCfg.tagline || '');
    const orgAddress = isTa ? (orgCfg.address_ta || orgCfg.address || 'Indiranagar 100ft Road, Bengaluru, Karnataka 560038') : (orgCfg.address || 'Indiranagar 100ft Road, Bengaluru, Karnataka 560038');

    const colProdLabel = isTa ? (colProductTaInput.value.trim() || colProductInput.value || 'பொருள் / சேவை') : (colProductInput.value || 'Product / Service');
    const colQtyLabel = isTa ? (colQtyTaInput.value.trim() || colQtyInput.value || 'அளவு') : (colQtyInput.value || 'Quantity');
    const colPriceLabel = isTa ? (colPriceTaInput.value.trim() || colPriceInput.value || 'விலை') : (colPriceInput.value || 'Price per unit');
    const colTotalLabel = isTa ? (colTotalTaInput.value.trim() || colTotalInput.value || 'தொகை') : (colTotalInput.value || 'Amount');

    const notesText = isTa ? (defaultNotesTaInput.value.trim() || defaultNotesInput.value || '15 நாட்களுக்குள் பணம் செலுத்தப்பட வேண்டும்.') : (defaultNotesInput.value || 'Payment is due within 15 days of invoice date.');
    const footerText = isTa ? (footerMessageTaInput.value.trim() || footerMessageInput.value || 'தங்கள் வணிகத்திற்கு நன்றி!') : (footerMessageInput.value || 'Thank you for your business!');
    const custSigText = isTa ? (custSigLabelTaInput.value.trim() || custSigLabelInput.value || 'வாடிக்கையாளர் கையொப்பம்') : (custSigLabelInput.value || 'Customer Signature');
    const authSigText = isTa ? (authSigLabelTaInput.value.trim() || authSigLabelInput.value || 'அங்கீகரிக்கப்பட்ட கையொப்பம்') : (authSigLabelInput.value || 'Authorized Signature');

    // Sample line items
    const sampleItems = [
      { name: isTa ? 'பாயிண்ட் ஆஃப் சேல் டெர்மினல் X1' : 'Point of Sale Terminal X1', qty: 1, price: 18500, total: 18500 },
      { name: isTa ? 'தெர்மல் பில்லிங் காகித சுருள்கள் (50 பெட்டி)' : 'Thermal Billing Paper Rolls (Box of 50)', qty: 2, price: 1250, total: 2500 },
      { name: isTa ? 'கிளவுட் காப்பு & ஒத்திசைவு (1 வருடம்)' : 'Cloud Backup & Sync (1 Year)', qty: 1, price: 1500, total: 1500 }
    ];
    const subtotal = 22500;
    const tax = 4050; // 18% GST
    const grandTotal = 26550;

    paperContainer.innerHTML = `
      <!-- Bill Header -->
      <div class="bill-paper-header">
        <div>
          ${logoData ? `<img src="${logoData}" class="bill-paper-logo" alt="Logo" />` : `<div style="font-size: 1.35rem; font-weight: 800; color: var(--color-primary-700);">${orgName}</div>`}
          ${showTaglineCheckbox.checked && orgTagline ? `<div style="font-size: 0.78rem; color: #64748b; font-style: italic; margin-top: 2px;">${orgTagline}</div>` : ''}
          <div style="font-size: 0.76rem; color: #475569; margin-top: 6px; max-width: 280px; line-height: 1.4;">
            ${orgAddress}<br />
            Ph: ${orgCfg.phone || '+91 80 4123 4567'} • Web: ${orgCfg.website || 'northstar.studio'}
          </div>
        </div>

        <div class="bill-invoice-title">
          <h2>${isTa ? 'வரி விலைப்பட்டியல்' : 'TAX INVOICE'}</h2>
          <div style="font-size: 0.82rem; font-weight: 700; color: var(--color-text-main); margin-top: 4px;">${billNo}</div>
          <div style="font-size: 0.76rem; color: #64748b;">${isTa ? 'குறிப்பு' : 'Ref'}: ${orderNo}</div>
          <div style="font-size: 0.76rem; color: #64748b;">${isTa ? 'தேதி' : 'Date'}: 2026-11-23</div>
        </div>
      </div>

      <!-- Bill To Meta -->
      <div style="display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 0.8rem; background: #fafbfc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px;">
        <div>
          <span style="font-size: 0.72rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">${isTa ? 'வாடிக்கையாளர் விவரங்கள்:' : 'Billed To:'}</span>
          <div style="font-weight: 700; color: #0f172a; font-size: 0.9rem; margin-top: 2px;">${isTa ? 'கிரீன் லீஃப் கபே' : 'Green Leaf Cafe'}</div>
          <div style="color: #475569;">${isTa ? 'இந்திராநகர், பெங்களூரு - 560038' : 'Indiranagar HAL 2nd Stage, Bengaluru - 560038'}</div>
          <div style="color: #64748b;">${isTa ? 'தொலைபேசி' : 'Phone'}: +91 98765 43210 • GSTIN: 29AABCU9603R1ZX</div>
        </div>
        <div style="text-align: right;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">${isTa ? 'கட்டண விதிமுறைகள்:' : 'Payment Terms:'}</span>
          <div style="font-weight: 600; color: #059669; margin-top: 2px;">${isTa ? '15 நாட்கள்' : 'Net 15 Days'}</div>
          <div style="color: #64748b;">${isTa ? 'கடைசி தேதி' : 'Due Date'}: 2026-12-08</div>
        </div>
      </div>

      <!-- Itemized Table with Customized Column Labels -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 0.82rem;">
        <thead>
          <tr style="background: #f1f5f9; border-top: 1px solid #cbd5e1; border-bottom: 2px solid #94a3b8;">
            <th style="padding: 8px 10px; text-align: left; font-weight: 700; color: #334155;">${colProdLabel}</th>
            <th style="padding: 8px 10px; text-align: center; font-weight: 700; color: #334155; width: 80px;">${colQtyLabel}</th>
            <th style="padding: 8px 10px; text-align: right; font-weight: 700; color: #334155; width: 110px;">${colPriceLabel}</th>
            <th style="padding: 8px 10px; text-align: right; font-weight: 700; color: #334155; width: 110px;">${colTotalLabel}</th>
          </tr>
        </thead>
        <tbody>
          ${sampleItems.map(item => `
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px 10px; font-weight: 500; color: #1e293b;">${item.name}</td>
              <td style="padding: 8px 10px; text-align: center;">${item.qty}</td>
              <td style="padding: 8px 10px; text-align: right;">${formatCurrency(item.price, cur)}</td>
              <td style="padding: 8px 10px; text-align: right; font-weight: 600; color: #0f172a;">${formatCurrency(item.total, cur)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <!-- Totals Summary -->
      <div style="display: flex; justify-content: flex-end; margin-bottom: 20px;">
        <div style="width: 240px; font-size: 0.82rem;">
          <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #475569;">
            <span>${isTa ? 'கூட்டுத்தொகை:' : 'Subtotal:'}</span>
            <span>${formatCurrency(subtotal, cur)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #475569;">
            <span>GST (18%):</span>
            <span>${formatCurrency(tax, cur)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; border-top: 2px solid #0f172a; font-weight: 800; font-size: 0.95rem; color: var(--color-primary-800);">
            <span>${isTa ? 'மொத்த தொகை:' : 'Total Payable:'}</span>
            <span>${formatCurrency(grandTotal, cur)}</span>
          </div>
        </div>
      </div>

      <!-- GPay Number (Optional) -->
      ${gpayNumberInput && gpayNumberInput.value.trim() ? `
        <div style="margin-bottom: 14px; padding: 8px 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; font-size: 0.78rem; color: #166534; display: flex; align-items: center; justify-content: space-between;">
          <strong>${isTa ? 'GPay / UPI எண்:' : 'GPay Number:'}</strong>
          <span style="font-weight: 700; font-family: var(--font-mono);">${gpayNumberInput.value.trim()}</span>
        </div>
      ` : ''}

      <!-- Notes -->
      <div style="margin-bottom: 22px; padding: 10px 14px; background: #fafbfc; border-left: 3px solid var(--color-primary-600); border-radius: 4px; font-size: 0.78rem; color: #475569;">
        <strong>${isTa ? 'குறிப்புகள்:' : 'Notes:'}</strong><br />
        ${notesText}
      </div>

      <!-- Signature Blocks -->
      <div style="display: flex; justify-content: space-between; margin-top: 32px; padding-top: 14px; border-top: 1px dashed #cbd5e1; font-size: 0.78rem;">
        <div style="text-align: center; width: 180px;">
          <div style="height: 38px;"></div>
          <div style="border-top: 1px solid #64748b; padding-top: 4px; font-weight: 600; color: #334155;">
            ${custSigText}
          </div>
        </div>

        <div style="text-align: center; width: 200px;">
          <div style="font-size: 0.74rem; color: #64748b; margin-bottom: 2px;">${isTa ? `நிறுவனத்திற்காக ${orgName}` : `For ${orgName}`}</div>
          <div style="font-weight: 700; color: #0f172a;">${officialNameInput.value || 'Alex Morgan'}</div>
          <div style="font-size: 0.7rem; color: #64748b;">${officialContactInput.value || '+91 98765 40000'}</div>
          <div style="border-top: 1px solid #64748b; margin-top: 8px; padding-top: 4px; font-weight: 600; color: #334155;">
            ${authSigText}
          </div>
        </div>
      </div>

      <!-- Footer Message & Social -->
      <div style="text-align: center; margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 0.75rem; color: #64748b;">
        <div style="font-weight: 600; color: #334155; margin-bottom: 4px;">
          ${footerText}
        </div>
        ${showSocialCheckbox.checked && (orgCfg.instagram || orgCfg.facebook) ? `
          <div style="font-size: 0.7rem; color: #94a3b8;">
            ${orgCfg.instagram ? `Instagram: ${orgCfg.instagram}` : ''} ${orgCfg.facebook ? `• Facebook: ${orgCfg.facebook}` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  // Hook all inputs to update the preview in real time
  const allInputs = container.querySelectorAll('input, select, textarea');
  allInputs.forEach(inp => {
    inp.addEventListener('input', updateBillPreview);
    inp.addEventListener('change', updateBillPreview);
  });

  // Reset defaults
  container.querySelector('#resetBillCfgBtn').addEventListener('click', () => {
    if (confirm('Reset all bill customization fields back to original defaults?')) {
      billPrefixInput.value = 'NS-';
      nextBillSeqInput.value = 109;
      orderPrefixInput.value = 'ORD-';
      nextOrderSeqInput.value = 8;
      currencySelect.value = 'INR';
      paperSizeSelect.value = 'A4';
      colProductInput.value = 'Product / Service';
      colProductTaInput.value = 'பொருள் / சேவை';
      colQtyInput.value = 'Quantity';
      colQtyTaInput.value = 'அளவு';
      colPriceInput.value = 'Price per unit';
      colPriceTaInput.value = 'விலை';
      colTotalInput.value = 'Amount';
      colTotalTaInput.value = 'தொகை';
      showTaglineCheckbox.checked = true;
      showSocialCheckbox.checked = true;
      defaultNotesInput.value = 'Payment is due within 15 days of invoice date. Cheques / transfers payable to Northstar Studio.';
      defaultNotesTaInput.value = '15 நாட்களுக்குள் பணம் செலுத்தப்பட வேண்டும்.';
      footerMessageInput.value = 'Thank you for your business! From cart to cash, effortlessly.';
      footerMessageTaInput.value = 'தங்கள் வணிகத்திற்கு நன்றி! கூடை முதல் பணம் வரை, மிக எளிதாக.';
      officialNameInput.value = 'Alex Morgan';
      officialContactInput.value = '+91 98765 40000';
      if (gpayNumberInput) gpayNumberInput.value = '';
      authSigLabelInput.value = 'Authorized Signature';
      authSigLabelTaInput.value = 'அங்கீகரிக்கப்பட்ட கையொப்பம்';
      custSigLabelInput.value = 'Customer Signature';
      custSigLabelTaInput.value = 'வாடிக்கையாளர் கையொப்பம்';
      updateBillPreview();
      showToast('Customization fields reset to defaults.');
    }
  });

  // Save Settings
  container.querySelector('#saveBillCfgBtn').addEventListener('click', () => {
    const updated = {
      billPrefix: billPrefixInput.value.trim() || 'NS-',
      nextBillSeq: parseInt(nextBillSeqInput.value, 10) || 109,
      orderPrefix: orderPrefixInput.value.trim() || 'ORD-',
      nextOrderSeq: parseInt(nextOrderSeqInput.value, 10) || 8,
      currency: currencySelect.value,
      paperSize: paperSizeSelect.value,
      colProductLabel: colProductInput.value.trim() || 'Product / Service',
      colProductLabel_ta: colProductTaInput.value.trim(),
      colQtyLabel: colQtyInput.value.trim() || 'Quantity',
      colQtyLabel_ta: colQtyTaInput.value.trim(),
      colPriceLabel: colPriceInput.value.trim() || 'Price per unit',
      colPriceLabel_ta: colPriceTaInput.value.trim(),
      colTotalLabel: colTotalInput.value.trim() || 'Amount',
      colTotalLabel_ta: colTotalTaInput.value.trim(),
      showTagline: showTaglineCheckbox.checked,
      showSocialHandles: showSocialCheckbox.checked,
      defaultNotes: defaultNotesInput.value.trim(),
      defaultNotes_ta: defaultNotesTaInput.value.trim(),
      footerMessage: footerMessageInput.value.trim(),
      footerMessage_ta: footerMessageTaInput.value.trim(),
      officialName: officialNameInput.value.trim(),
      officialContact: officialContactInput.value.trim(),
      gpayNumber: gpayNumberInput ? gpayNumberInput.value.trim() : '',
      officialSignatureLabel: authSigLabelInput.value.trim(),
      officialSignatureLabel_ta: authSigLabelTaInput.value.trim(),
      customerSignatureLabel: custSigLabelInput.value.trim(),
      customerSignatureLabel_ta: custSigLabelTaInput.value.trim()
    };

    saveSettings('bill', updated);
    showToast('Bill customization settings saved successfully!');
  });

  // Save Google Drive Webhook
  const saveWebhookBtn = container.querySelector('#saveWebhookBtn');
  const driveWebhookInput = container.querySelector('#cfgDriveWebhookUrl');
  const webhookStatusBadge = container.querySelector('#webhookStatusBadge');

  if (saveWebhookBtn && driveWebhookInput) {
    saveWebhookBtn.addEventListener('click', () => {
      const url = driveWebhookInput.value.trim();
      setDriveWebhookUrl(url);
      if (webhookStatusBadge) {
        webhookStatusBadge.textContent = url ? 'Connected' : 'Setup Needed';
        webhookStatusBadge.className = `badge ${url ? 'badge-paid' : 'badge-pending'}`;
      }
      showToast(url ? 'Google Drive Webhook saved & connected!' : 'Webhook URL cleared.');
    });
  }

  // Initial preview render
  updateBillPreview();
}

export { renderBillCustomizationModule };
