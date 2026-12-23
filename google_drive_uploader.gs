// Google Apps Script Web App for uploading bill images to your Drive folder.
// Folder ID: 105SjsYXQfpBZUv90P44Ugafkh861wWVD
//
// Setup instructions:
// 1. Go to https://script.google.com and click "New project".
// 2. Paste this entire code into Code.gs and save.
// 3. Click "Deploy" -> "New deployment".
// 4. Select type: "Web app".
// 5. Description: "Zynk Bill Image Uploader".
// 6. Execute as: "Me" (your Google account).
// 7. Who has access: "Anyone" (allows your Zynk frontend to upload images).
// 8. Click "Deploy", authorize access, and copy the Web App URL (ends with /exec).
// 9. Add the URL to your .env file: GOOGLE_DRIVE_WEBHOOK_URL=https://script.google.com/macros/s/.../exec

const FOLDER_ID = '105SjsYXQfpBZUv90P44Ugafkh861wWVD';

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const folder = DriveApp.getFolderById(FOLDER_ID);
    
    // data.base64 is a base64 encoded PNG or data URL: "data:image/png;base64,..."
    let base64Data = data.base64;
    if (base64Data.indexOf(',') > -1) {
      base64Data = base64Data.split(',')[1];
    }
    
    const decoded = Utilities.base64Decode(base64Data);
    const blob = Utilities.newBlob(decoded, 'image/png', data.fileName || 'invoice.png');
    const file = folder.createFile(blob);
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      fileId: file.getId(),
      fileUrl: file.getUrl(),
      fileName: file.getName()
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: 'online',
    folderId: FOLDER_ID
  })).setMimeType(ContentService.MimeType.JSON);
}
