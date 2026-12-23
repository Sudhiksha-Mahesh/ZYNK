// modules/organization.js – Organization Profile & Branding Management for Phase 2

import { getSettings, saveSettings } from '../js/mock-data.js';
import { saveMediaAsset, getMediaAsset, removeMediaAsset } from '../js/idb-storage.js';
import { showToast } from '../js/utils/ui.js';

const LOGO_STORAGE_KEY = 'org_logo_current';

async function renderOrganizationModule(container) {
  const currentSettings = getSettings('org');
  let loadedLogoData = await getMediaAsset(LOGO_STORAGE_KEY);
  if (!loadedLogoData) {
    loadedLogoData = currentSettings.logo || 'assets/logo.svg';
  }

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 24px;">
      <!-- Page Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Organization Profile</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Set your company identity, registered address, and branding. This data directly populates generated bills and receipts.
          </p>
        </div>
        <div style="display: flex; gap: 10px;">
          <button id="resetOrgBtn" type="button" class="btn btn-outline">
            <i data-lucide="rotate-ccw" style="width: 15px; height: 15px;"></i>
            <span>Reset Defaults</span>
          </button>
          <button id="saveOrgBtn" type="button" class="btn btn-primary">
            <i data-lucide="check" style="width: 15px; height: 15px;"></i>
            <span>Save Profile</span>
          </button>
        </div>
      </div>

      <!-- Two-Column Grid: Form on Left (60%), Live Preview on Right (40%) -->
      <div style="display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 24px;" id="orgGrid">
        <!-- Form Column -->
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <!-- Section A: Brand Identity -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>A. Brand Identity</h3>
                <p>Company name, tagline, and official brand logo for invoices</p>
              </div>
            </div>
            <div class="card-body">
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="orgName">Organization Name <span class="required">*</span></label>
                  <input
                    type="text"
                    id="orgName"
                    class="form-input"
                    required
                    placeholder="e.g. Northstar Studio"
                    value="${currentSettings.name || ''}"
                  />
                </div>
                <div class="form-group">
                  <label class="form-label" for="orgNameTa">Organization Name (Tamil / தமிழ்) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
                  <input
                    type="text"
                    id="orgNameTa"
                    class="form-input"
                    style="font-family: var(--font-tamil);"
                    placeholder="எ.கா. நார்த்ஸ்டார் ஸ்டுடியோ"
                    value="${currentSettings.name_ta || ''}"
                  />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="orgTagline">Brand Tagline</label>
                  <input
                    type="text"
                    id="orgTagline"
                    class="form-input"
                    placeholder="e.g. From cart to cash, effortlessly."
                    value="${currentSettings.tagline || ''}"
                  />
                </div>
                <div class="form-group">
                  <label class="form-label" for="orgTaglineTa">Brand Tagline (Tamil / தமிழ்) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
                  <input
                    type="text"
                    id="orgTaglineTa"
                    class="form-input"
                    style="font-family: var(--font-tamil);"
                    placeholder="எ.கா. கூடை முதல் பணம் வரை, மிக எளிதாக."
                    value="${currentSettings.tagline_ta || ''}"
                  />
                </div>
              </div>

              <!-- Logo Upload Section -->
              <div class="form-group">
                <label class="form-label">Organization Logo</label>
                <div style="display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap;">
                  <!-- Logo Preview Box -->
                  <div
                    id="logoPreviewBox"
                    style="width: 160px; height: 90px; border: 2px dashed var(--color-border); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; background: #fafbfc; overflow: hidden; position: relative;"
                  >
                    ${loadedLogoData ? `<img src="${loadedLogoData}" id="previewImg" style="max-width: 100%; max-height: 100%; object-fit: contain;" />` : `<span id="noLogoPlaceholder" style="font-size: 0.76rem; color: var(--color-text-muted); text-align: center; padding: 6px;">No logo uploaded</span>`}
                  </div>

                  <!-- Logo Controls -->
                  <div style="display: flex; flex-direction: column; gap: 8px; flex: 1; min-width: 200px;">
                    <div style="display: flex; gap: 8px;">
                      <label class="btn btn-outline btn-sm" style="cursor: pointer;">
                        <i data-lucide="upload" style="width: 14px; height: 14px;"></i>
                        <span>Upload Logo</span>
                        <input type="file" id="logoFileInput" accept="image/png, image/jpeg, image/jpg, image/svg+xml" style="display: none;" />
                      </label>
                      <button type="button" id="removeLogoBtn" class="btn btn-ghost btn-sm" style="color: #dc2626;" ${!loadedLogoData ? 'disabled' : ''}>
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                        <span>Remove</span>
                      </button>
                    </div>
                    <span class="form-hint">Accepted: PNG, JPG, JPEG, SVG. Maximum size: 2MB. Stored locally via IndexedDB.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Section B: Contact Details -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>B. Organization Contact Details</h3>
                <p>Official communication channels printed on bill headers</p>
              </div>
            </div>
            <div class="card-body">
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="orgAddress">Registered Business Address</label>
                  <textarea
                    id="orgAddress"
                    class="form-textarea"
                    placeholder="Street, Landmark, City, State, Pincode"
                  >${currentSettings.address || ''}</textarea>
                </div>
                <div class="form-group">
                  <label class="form-label" for="orgAddressTa">Registered Address (Tamil / தமிழ்) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
                  <textarea
                    id="orgAddressTa"
                    class="form-textarea"
                    style="font-family: var(--font-tamil);"
                    placeholder="முகவரி (தமிழ்): தெரு, பகுதி, நகரம், மாநிலம், அஞ்சல் குறியீடு"
                  >${currentSettings.address_ta || ''}</textarea>
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="orgPhone">Primary Phone</label>
                  <input
                    type="text"
                    id="orgPhone"
                    class="form-input"
                    placeholder="+91 80 4123 4567"
                    value="${currentSettings.phone || ''}"
                  />
                </div>
                <div class="form-group">
                  <label class="form-label" for="orgWhatsapp">WhatsApp Business Number</label>
                  <input
                    type="text"
                    id="orgWhatsapp"
                    class="form-input"
                    placeholder="+91 98765 43210"
                    value="${currentSettings.whatsapp || ''}"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Section C: Social Media & Web -->
          <div class="card">
            <div class="card-header">
              <div class="card-title-group">
                <h3>C. Social Media & Web Presence</h3>
                <p>Social links displayed on invoice footers and digital receipts</p>
              </div>
            </div>
            <div class="card-body">
              <div class="form-group">
                <label class="form-label" for="orgWebsite">Website URL</label>
                <input
                  type="url"
                  id="orgWebsite"
                  class="form-input"
                  placeholder="https://yourbusiness.com"
                  value="${currentSettings.website || ''}"
                />
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="orgInstagram">Instagram Handle</label>
                  <input
                    type="text"
                    id="orgInstagram"
                    class="form-input"
                    placeholder="@yourbusiness"
                    value="${currentSettings.instagram || ''}"
                  />
                </div>
                <div class="form-group">
                  <label class="form-label" for="orgFacebook">Facebook Page</label>
                  <input
                    type="text"
                    id="orgFacebook"
                    class="form-input"
                    placeholder="facebook.com/yourbusiness"
                    value="${currentSettings.facebook || ''}"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Live Organization Preview Column -->
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <div class="card" style="position: sticky; top: 20px;">
            <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
              <div class="card-title-group">
                <h3>Live Profile Preview</h3>
                <p>Real-time visual preview of how bills and headers display your brand</p>
              </div>
              <div style="display: flex; align-items: center; gap: 6px;">
                <label style="font-size: 0.76rem; font-weight: 700; color: var(--color-text-secondary); margin: 0;">Preview:</label>
                <select id="previewLangSelect" class="form-select" style="padding: 2px 8px; font-size: 0.78rem; font-weight: 600; width: auto;">
                  <option value="en">English</option>
                  <option value="ta">Tamil (தமிழ்)</option>
                </select>
              </div>
            </div>
            <div class="card-body">
              <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: var(--radius-lg); padding: 24px; box-shadow: var(--shadow-sm);">
                <!-- Brand Header in Preview -->
                <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid var(--color-primary-600); padding-bottom: 16px; margin-bottom: 16px;">
                  <div>
                    <div id="livePreviewLogoContainer" style="margin-bottom: 8px;">
                      ${loadedLogoData ? `<img src="${loadedLogoData}" style="max-height: 48px; max-width: 160px; object-fit: contain;" />` : `<div style="font-size: 1.4rem; font-weight: 800; color: var(--color-primary-700); letter-spacing: -0.02em;" id="livePreviewFallbackLogo">${currentSettings.name || 'Northstar Studio'}</div>`}
                    </div>
                    <div id="livePreviewName" style="font-size: 1.15rem; font-weight: 700; color: var(--color-text-main);">
                      ${currentSettings.name || 'Organization Name'}
                    </div>
                    <div id="livePreviewTagline" style="font-size: 0.78rem; color: var(--color-text-secondary); font-style: italic;">
                      ${currentSettings.tagline || 'Tagline will appear here'}
                    </div>
                  </div>
                  <div style="text-align: right;">
                    <span class="badge badge-paid">Verified Workspace</span>
                  </div>
                </div>

                <!-- Contact Info in Preview -->
                <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.82rem; color: var(--color-text-secondary); margin-bottom: 16px;">
                  <div style="display: flex; align-items: flex-start; gap: 8px;">
                    <i data-lucide="map-pin" style="width: 14px; height: 14px; color: var(--color-primary-600); margin-top: 3px; flex-shrink: 0;"></i>
                    <span id="livePreviewAddress">${currentSettings.address || 'Address not configured'}</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <i data-lucide="phone" style="width: 14px; height: 14px; color: var(--color-primary-600); flex-shrink: 0;"></i>
                    <span id="livePreviewPhone">${currentSettings.phone || 'Phone not set'}</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <i data-lucide="message-circle" style="width: 14px; height: 14px; color: #059669; flex-shrink: 0;"></i>
                    <span id="livePreviewWhatsapp">WhatsApp: ${currentSettings.whatsapp || 'Not set'}</span>
                  </div>
                </div>

                <!-- Web and Social Footer in Preview -->
                <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 10px 14px; font-size: 0.76rem; display: flex; flex-direction: column; gap: 4px; color: var(--color-text-muted);">
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <i data-lucide="globe" style="width: 12px; height: 12px; color: var(--color-primary-600);"></i>
                    <span id="livePreviewWeb">${currentSettings.website || 'https://website.com'}</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 12px;">
                    <span id="livePreviewIg">Instagram: ${currentSettings.instagram || '—'}</span>
                    <span>•</span>
                    <span id="livePreviewFb">FB: ${currentSettings.facebook || '—'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  attachOrgListeners(container, loadedLogoData);
  if (window.lucide) window.lucide.createIcons();
}

function attachOrgListeners(container, initialLogo) {
  let activeLogoData = initialLogo;
  let previewLang = 'en';

  const orgNameInput = container.querySelector('#orgName');
  const orgNameTaInput = container.querySelector('#orgNameTa');
  const orgTaglineInput = container.querySelector('#orgTagline');
  const orgTaglineTaInput = container.querySelector('#orgTaglineTa');
  const orgAddressInput = container.querySelector('#orgAddress');
  const orgAddressTaInput = container.querySelector('#orgAddressTa');
  const orgPhoneInput = container.querySelector('#orgPhone');
  const orgWhatsappInput = container.querySelector('#orgWhatsapp');
  const orgWebsiteInput = container.querySelector('#orgWebsite');
  const orgInstagramInput = container.querySelector('#orgInstagram');
  const orgFacebookInput = container.querySelector('#orgFacebook');
  const previewLangSelect = container.querySelector('#previewLangSelect');

  const fileInput = container.querySelector('#logoFileInput');
  const removeLogoBtn = container.querySelector('#removeLogoBtn');
  const logoBox = container.querySelector('#logoPreviewBox');

  const liveName = container.querySelector('#livePreviewName');
  const liveTagline = container.querySelector('#livePreviewTagline');
  const liveAddress = container.querySelector('#livePreviewAddress');
  const livePhone = container.querySelector('#livePreviewPhone');
  const liveWhatsapp = container.querySelector('#livePreviewWhatsapp');
  const liveWeb = container.querySelector('#livePreviewWeb');
  const liveIg = container.querySelector('#livePreviewIg');
  const liveFb = container.querySelector('#livePreviewFb');
  const liveLogoContainer = container.querySelector('#livePreviewLogoContainer');

  function updateLivePreview() {
    const isTa = previewLang === 'ta';
    const nameVal = isTa ? (orgNameTaInput.value.trim() || orgNameInput.value.trim() || 'Organization Name') : (orgNameInput.value.trim() || 'Organization Name');
    const taglineVal = isTa ? (orgTaglineTaInput.value.trim() || orgTaglineInput.value.trim() || 'Tagline will appear here') : (orgTaglineInput.value.trim() || 'Tagline will appear here');
    const addressVal = isTa ? (orgAddressTaInput.value.trim() || orgAddressInput.value.trim() || 'Address not configured') : (orgAddressInput.value.trim() || 'Address not configured');

    liveName.textContent = nameVal;
    liveName.style.fontFamily = isTa && orgNameTaInput.value.trim() ? 'var(--font-tamil)' : 'inherit';

    liveTagline.textContent = taglineVal;
    liveTagline.style.fontFamily = isTa && orgTaglineTaInput.value.trim() ? 'var(--font-tamil)' : 'inherit';

    liveAddress.textContent = addressVal;
    liveAddress.style.fontFamily = isTa && orgAddressTaInput.value.trim() ? 'var(--font-tamil)' : 'inherit';

    livePhone.textContent = orgPhoneInput.value.trim() || 'Phone not set';
    liveWhatsapp.textContent = 'WhatsApp: ' + (orgWhatsappInput.value.trim() || 'Not set');
    liveWeb.textContent = orgWebsiteInput.value.trim() || 'https://website.com';
    liveIg.textContent = 'Instagram: ' + (orgInstagramInput.value.trim() || '—');
    liveFb.textContent = 'FB: ' + (orgFacebookInput.value.trim() || '—');

    if (activeLogoData) {
      liveLogoContainer.innerHTML = `<img src="${activeLogoData}" style="max-height: 48px; max-width: 160px; object-fit: contain;" />`;
    } else {
      liveLogoContainer.innerHTML = `<div style="font-size: 1.4rem; font-weight: 800; color: var(--color-primary-700); letter-spacing: -0.02em;">${nameVal}</div>`;
    }
  }

  if (previewLangSelect) {
    previewLangSelect.addEventListener('change', (e) => {
      previewLang = e.target.value;
      updateLivePreview();
    });
  }

  // Real-time input synchronization
  [orgNameInput, orgNameTaInput, orgTaglineInput, orgTaglineTaInput, orgAddressInput, orgAddressTaInput, orgPhoneInput, orgWhatsappInput, orgWebsiteInput, orgInstagramInput, orgFacebookInput].forEach(inp => {
    if (inp) inp.addEventListener('input', updateLivePreview);
  });

  // Handle Logo File Upload
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      showToast('Please upload a valid PNG, JPG, or SVG image.', 'error');
      return;
    }

    // Validate size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      showToast('Logo file size must be less than 2MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      activeLogoData = event.target.result;
      logoBox.innerHTML = `<img src="${activeLogoData}" style="max-width: 100%; max-height: 100%; object-fit: contain;" />`;
      removeLogoBtn.disabled = false;
      updateLivePreview();
      showToast('Logo ready to save. Click "Save Profile" to apply.');
    };
    reader.readAsDataURL(file);
  });

  // Remove Logo
  removeLogoBtn.addEventListener('click', () => {
    activeLogoData = null;
    fileInput.value = '';
    logoBox.innerHTML = `<span style="font-size: 0.76rem; color: var(--color-text-muted); text-align: center; padding: 6px;">No logo uploaded</span>`;
    removeLogoBtn.disabled = true;
    updateLivePreview();
    showToast('Logo removed from draft. Click "Save Profile" to commit.');
  });

  // Reset defaults
  container.querySelector('#resetOrgBtn').addEventListener('click', () => {
    if (confirm('Reset organization profile back to default demo settings?')) {
      orgNameInput.value = 'Northstar Studio';
      orgNameTaInput.value = 'நார்த்ஸ்டார் ஸ்டுடியோ';
      orgTaglineInput.value = 'From cart to cash, effortlessly.';
      orgTaglineTaInput.value = 'கூடை முதல் பணம் வரை, மிக எளிதாக.';
      orgAddressInput.value = 'Indiranagar 100ft Road, Bengaluru, Karnataka 560038';
      orgAddressTaInput.value = 'இந்திரா நகர் 100 அடி சாலை, பெங்களூரு, கர்நாடகா 560038';
      orgPhoneInput.value = '+91 80 4123 4567';
      orgWhatsappInput.value = '+91 98765 43210';
      orgWebsiteInput.value = 'https://northstar.studio';
      orgInstagramInput.value = '@northstar.studio';
      orgFacebookInput.value = 'facebook.com/northstarstudio';
      activeLogoData = 'assets/logo.svg';
      logoBox.innerHTML = `<img src="${activeLogoData}" id="previewImg" style="max-width: 100%; max-height: 100%; object-fit: contain;" />`;
      removeLogoBtn.disabled = false;
      updateLivePreview();
      const nameEl = document.getElementById('sidebarWorkspaceName');
      if (nameEl) nameEl.textContent = 'Northstar Studio';
      window.dispatchEvent(new CustomEvent('org-profile-updated'));
      showToast('Fields reset to defaults.');
    }
  });

  // Save Organization Profile
  container.querySelector('#saveOrgBtn').addEventListener('click', async () => {
    const name = orgNameInput.value.trim();
    if (!name) {
      showToast('Organization Name is required.', 'error');
      orgNameInput.focus();
      return;
    }

    // Persist logo in IndexedDB
    if (activeLogoData) {
      await saveMediaAsset(LOGO_STORAGE_KEY, activeLogoData);
    } else {
      await removeMediaAsset(LOGO_STORAGE_KEY);
    }

    saveSettings('org', {
      name,
      name_ta: orgNameTaInput.value.trim(),
      tagline: orgTaglineInput.value.trim(),
      tagline_ta: orgTaglineTaInput.value.trim(),
      address: orgAddressInput.value.trim(),
      address_ta: orgAddressTaInput.value.trim(),
      phone: orgPhoneInput.value.trim(),
      whatsapp: orgWhatsappInput.value.trim(),
      website: orgWebsiteInput.value.trim(),
      instagram: orgInstagramInput.value.trim(),
      facebook: orgFacebookInput.value.trim(),
      hasCustomLogo: Boolean(activeLogoData)
    });

    const nameEl = document.getElementById('sidebarWorkspaceName');
    if (nameEl) nameEl.textContent = name;
    window.dispatchEvent(new CustomEvent('org-profile-updated'));

    showToast('Organization profile saved successfully!');
  });
}

export { renderOrganizationModule };
