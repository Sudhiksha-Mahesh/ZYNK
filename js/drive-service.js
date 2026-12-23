// js/drive-service.js – Google Drive Image Rendering & Upload Service

import { renderBillDocumentHTML } from '../modules/bills.js';
import { getSettings } from './mock-data.js';
import { getMediaAsset } from './idb-storage.js';
import {
  GOOGLE_DRIVE_FOLDER_ID,
  GOOGLE_DRIVE_FOLDER_URL,
  GOOGLE_DRIVE_WEBHOOK_URL
} from './drive-config.js';

export { GOOGLE_DRIVE_FOLDER_ID, GOOGLE_DRIVE_FOLDER_URL };
export const GOOGLE_DRIVE_WEBHOOK_URL_KEY = 'zynk_gdrive_webhook_url';

export function getDriveWebhookUrl() {
  return localStorage.getItem(GOOGLE_DRIVE_WEBHOOK_URL_KEY) || GOOGLE_DRIVE_WEBHOOK_URL || '';
}

export function setDriveWebhookUrl(url) {
  if (url) {
    localStorage.setItem(GOOGLE_DRIVE_WEBHOOK_URL_KEY, url.trim());
  } else {
    localStorage.removeItem(GOOGLE_DRIVE_WEBHOOK_URL_KEY);
  }
}

/**
 * Generate a PNG dataURL from a bill object off-screen using html2canvas
 */
export async function renderBillToImage(bill, language = null) {
  if (!window.html2canvas) {
    throw new Error('html2canvas library is not loaded');
  }

  const org = bill.snapshotOrg || getSettings('org');
  const billCfg = bill.snapshotBillCfg || getSettings('bill');
  const lang = language || bill.language || 'en';
  const orgLogoData = await getMediaAsset('org_logo_current') || org.logo || 'assets/logo.svg';

  // Create an off-screen staging container
  const staging = document.createElement('div');
  staging.style.position = 'fixed';
  staging.style.left = '-9999px';
  staging.style.top = '0';
  staging.style.width = '800px';
  staging.style.zIndex = '-1000';
  staging.style.background = '#ffffff';

  staging.innerHTML = renderBillDocumentHTML(bill, lang, org, billCfg, orgLogoData);
  document.body.appendChild(staging);

  try {
    const docElement = staging.querySelector('#printableBillDocument') || staging.firstElementChild;
    const canvas = await window.html2canvas(docElement, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff'
    });
    return canvas.toDataURL('image/png');
  } finally {
    if (document.body.contains(staging)) {
      document.body.removeChild(staging);
    }
  }
}

/**
 * Upload the rendered bill image to Google Drive
 */
export async function uploadBillImageToDrive(bill, language = null) {
  const fileName = `${bill.id || 'bill'}.png`;
  const dataUrl = await renderBillToImage(bill, language);
  const webhookUrl = getDriveWebhookUrl();

  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify({
          fileName,
          base64: dataUrl,
          folderId: GOOGLE_DRIVE_FOLDER_ID,
          billId: bill.id,
          orderId: bill.orderId,
          customer: bill.customer,
          amount: bill.amount,
          date: bill.date
        })
      });

      return {
        success: true,
        method: 'direct_upload',
        fileName,
        dataUrl,
        folderUrl: GOOGLE_DRIVE_FOLDER_URL,
        message: `Invoice image ${fileName} successfully saved to Google Drive!`
      };
    } catch (err) {
      console.warn('Webhook upload failed:', err);
    }
  }

  // Fallback: trigger download and open Drive folder
  const downloadLink = document.createElement('a');
  downloadLink.href = dataUrl;
  downloadLink.download = fileName;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);

  return {
    success: false,
    needsWebhook: true,
    fileName,
    dataUrl,
    folderUrl: GOOGLE_DRIVE_FOLDER_URL,
    message: `Bill image ${fileName} downloaded. Deploy the Google Apps Script webhook to save directly to Drive.`
  };
}

