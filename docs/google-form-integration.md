# 📋 Google Form → CK Classes ERP Integration Guide

This document outlines the complete architectural setup, field specifications, server configuration, and Google Apps Script codebase required to integrate Google Forms with the **CK Classes ERP System**.

---

## 🏗️ Architecture Overview

```
Google Form Submission
    ↓
Google Form Response Sheet
    ↓
Google Apps Script (onFormSubmit Trigger)
    ↓
POST /api/v1/public/google-forms/students (with x-api-key header)
    ↓
Server-Side Middleware (verifyGoogleFormApiKey & Server Tenant Resolution)
    ↓
Google Form Adapter (normalizeGoogleFormStudentData)
    ↓
StudentService.createStudent()  ← (Single Source of Truth)
    ↓
MongoDB Student Document
    ↓
Automatic FeeStructure Lookup & StudentFee Creation
```

---

## 📝 1. Google Form Questions & Field Setup

When creating your Google Form, ensure the question titles match either the exact text below or the standard ERP field names. The backend adapter automatically normalizes variations.

### Required Questions (Must be marked "Required" in Google Form)
1. **First Name** *(Short answer)*
2. **Last Name** *(Short answer)*
3. **Date of Birth** *(Date or Short answer in DD/MM/YYYY or YYYY-MM-DD)*
4. **Class/Grade** *(Dropdown selection - see exact values below)*
5. **Student Phone** *(Short answer - 10 digits)*
6. **Full Address** *(Paragraph / Short answer)*
7. **City** *(Short answer)*

### Optional Questions (Do NOT mark required)
* **Middle Name** *(Short answer)*
* **Gender** *(Dropdown: Male, Female, Other)*
* **Blood Group** *(Dropdown or Short answer: A+, A-, B+, B-, AB+, AB-, O+, O-)*
* **Category** *(Dropdown: General, OBC, SC, ST, EWS, Other)*
* **Religion** *(Short answer)*
* **Aadhaar Number** *(Short answer)*
* **Admission Date** *(Date or Short answer)*
* **Parent Phone** *(Short answer - 10 digits)*
* **Email Address** *(Short answer - Optional! Form submits successfully when empty)*
* **Pincode** *(Short answer - 6 digits)*
* **Father's Name** *(Short answer)*
* **Mother's Name** *(Short answer)*
* **Occupation** *(Short answer)*
* **Emergency Contact Name** *(Short answer)*
* **Emergency Contact Relationship** *(Short answer)*
* **Emergency Contact Phone** *(Short answer)*

---

## 🎓 2. Exact Supported Class Values

The **Class/Grade** dropdown in your Google Form MUST contain options matching these 18 standard ERP class strings:

```
Play Group
Nursery
LKG
UKG
Class 1
Class 2
Class 3
Class 4
Class 5
Class 6
Class 7
Class 8
Class 9
Class 10
Class 11 Science
Class 11 Commerce
Class 12 Science
Class 12 Commerce
```

---

## 🔑 3. Server Configuration (.env)

On your backend ERP server, set the `GOOGLE_FORM_API_KEY` in `server/.env`:

```env
GOOGLE_FORM_API_KEY=ck_gform_secret_key_2026
```

---

## ⚙️ 4. Google Apps Script Setup

### Step A: Open Apps Script Editor
1. Open the Google Sheet linked to your Google Form responses.
2. Click **Extensions** → **Apps Script**.
3. Clear any existing code in `Code.gs` and paste the script below.

### Step B: Configure Script Properties
1. In the Apps Script left sidebar, click ⚙️ **Project Settings**.
2. Scroll down to **Script Properties** and click **Add script property**.
3. Add the following two properties:
   - `ERP_API_URL`: `https://your-domain.com/api/v1/public/google-forms/students` *(or `http://YOUR_SERVER_IP:5050/api/v1/public/google-forms/students`)*
   - `GOOGLE_FORM_API_KEY`: `ck_gform_secret_key_2026`

### Step C: Complete Apps Script Code (`Code.gs`)

```javascript
/**
 * CK Classes ERP - Google Form Integration Apps Script
 * Automatically posts form responses to ERP public endpoint and updates sheet status.
 */

function onFormSubmit(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var lock = LockService.getScriptLock();
  
  // Prevent concurrent script execution collisions
  try {
    lock.waitLock(10000);
  } catch (err) {
    Logger.log("Could not obtain lock: " + err.toString());
  }

  try {
    var scriptProperties = PropertiesService.getScriptProperties();
    var apiUrl = scriptProperties.getProperty("ERP_API_URL");
    var apiKey = scriptProperties.getProperty("GOOGLE_FORM_API_KEY");

    if (!apiUrl || !apiKey) {
      Logger.log("ERROR: ERP_API_URL or GOOGLE_FORM_API_KEY Script Property is missing.");
      return;
    }

    // Ensure status tracking header columns exist in row 1
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var statusColIdx = ensureColumn(sheet, headers, "ERP STATUS");
    var idColIdx = ensureColumn(sheet, headers, "ERP STUDENT ID");
    var messageColIdx = ensureColumn(sheet, headers, "ERP MESSAGE");
    var importedAtColIdx = ensureColumn(sheet, headers, "ERP IMPORTED AT");

    // Determine target row
    var targetRow = e ? e.range.getRow() : sheet.getLastRow();
    
    // Read row values as key-value map from header row
    var rowValues = sheet.getRange(targetRow, 1, 1, headers.length).getValues()[0];
    var payload = {};
    
    for (var i = 0; i < headers.length; i++) {
      var headerName = String(headers[i]).trim();
      var cellVal = rowValues[i];
      if (headerName && cellVal !== "" && cellVal !== null && cellVal !== undefined) {
        // Format Date objects to ISO string
        if (Object.prototype.toString.call(cellVal) === '[object Date]') {
          var yyyy = cellVal.getFullYear();
          var mm = String(cellVal.getMonth() + 1).padStart(2, '0');
          var dd = String(cellVal.getDate()).padStart(2, '0');
          payload[headerName] = dd + '/' + mm + '/' + yyyy;
        } else {
          payload[headerName] = String(cellVal).trim();
        }
      }
    }

    // HTTP Request Options
    var options = {
      method: "post",
      contentType: "application/json",
      headers: {
        "x-api-key": apiKey
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    Logger.log("Sending request to ERP for row " + targetRow);
    var response = UrlFetchApp.fetch(apiUrl, options);
    var responseCode = response.getResponseCode();
    var responseText = response.getContentText();
    
    var jsonResp = {};
    try {
      jsonResp = JSON.parse(responseText);
    } catch (err) {
      jsonResp = { status: "ERROR", message: "Server returned non-JSON response: " + responseText };
    }

    var nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");

    if (responseCode === 201 || (jsonResp && jsonResp.success)) {
      sheet.getRange(targetRow, statusColIdx).setValue(jsonResp.status || "IMPORTED");
      sheet.getRange(targetRow, idColIdx).setValue(jsonResp.studentId || "N/A");
      sheet.getRange(targetRow, messageColIdx).setValue(jsonResp.message || "Student imported successfully");
      sheet.getRange(targetRow, importedAtColIdx).setValue(nowStr);
    } else if (responseCode === 409 || (jsonResp && jsonResp.status === "DUPLICATE")) {
      sheet.getRange(targetRow, statusColIdx).setValue("DUPLICATE");
      sheet.getRange(targetRow, idColIdx).setValue("N/A");
      sheet.getRange(targetRow, messageColIdx).setValue(jsonResp.message || "Student already exists");
      sheet.getRange(targetRow, importedAtColIdx).setValue(nowStr);
    } else {
      sheet.getRange(targetRow, statusColIdx).setValue("FAILED");
      sheet.getRange(targetRow, idColIdx).setValue("N/A");
      sheet.getRange(targetRow, messageColIdx).setValue(jsonResp.message || ("HTTP " + responseCode));
      sheet.getRange(targetRow, importedAtColIdx).setValue(nowStr);
    }

  } catch (err) {
    Logger.log("Exception during ERP submission: " + err.toString());
  } finally {
    lock.releaseLock();
  }
}

/**
 * Helper to get or create column index in sheet header
 */
function ensureColumn(sheet, headers, colName) {
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i]).trim() === colName) {
      return i + 1;
    }
  }
  // Column doesn't exist, append it
  var newColIdx = headers.length + 1;
  sheet.getRange(1, newColIdx).setValue(colName);
  headers.push(colName);
  return newColIdx;
}
```

### Step D: Set Up Form Submit Trigger
1. In Apps Script left sidebar, click ⏰ **Triggers** (Alarm Clock icon).
2. Click **Add Trigger** (bottom right).
3. Select function to run: `onFormSubmit`.
4. Select event source: `From spreadsheet`.
5. Select event type: `On form submit`.
6. Click **Save**.

---

## 💰 5. Automatic Fee Assignment Workflow

When a student is imported via Google Forms:
1. `StudentService.createStudent()` creates the `Student` document.
2. It immediately checks for an active `FeeStructure` matching the student's `class` for the current academic year (e.g., `2026-2027`).
3. If configured, it automatically generates a `StudentFee` record with:
   - `tuitionFee` & `transportFee` populated from the `FeeStructure`.
   - `paidAmount = 0`, `status = 'Unpaid'`.
   - `dueDate = Date.now() + 30 days`.
4. The imported student instantly appears in **Admin → Students** and **Fees → Student Fees** with their fee automatically calculated.

---

## 🛡️ 6. API Response Contracts

### Successful Import (HTTP 201)
```json
{
  "success": true,
  "status": "IMPORTED",
  "studentId": "CK20260025",
  "message": "Student imported successfully"
}
```

### Duplicate Record Detected (HTTP 409)
```json
{
  "success": false,
  "status": "DUPLICATE",
  "message": "Student already exists"
}
```

### Validation Failure (HTTP 400)
```json
{
  "success": false,
  "status": "VALIDATION_ERROR",
  "message": "Full Address is required",
  "errors": [
    { "field": "address", "message": "Full Address is required" }
  ]
}
```

### Unauthorized / Invalid API Key (HTTP 401)
```json
{
  "success": false,
  "status": "ERROR",
  "message": "Invalid or missing API Key"
}
```
