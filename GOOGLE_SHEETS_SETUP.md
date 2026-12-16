# ÉCLARIVE Version 1.0 — Google Sheets Analytics Setup Guide

**Developer:** Sooban Talha Technologies  
**Architecture:** Browser Game -> Vercel Serverless API (`/api/analytics`) -> Google Apps Script Web App (`Code.gs`) -> Google Spreadsheet

All credentials (`ANALYTICS_SHARED_SECRET` and `SPREADSHEET_ID`) remain strictly **server-side** in Vercel Environment Variables and Google Apps Script Script Properties. They are **never** exposed in browser JavaScript.

---

## Step 1: Create the Google Spreadsheet
1. Open [Google Sheets](https://sheets.google.com/) and create a new blank spreadsheet (e.g., `Eclarive_Analytics_v1`).
2. Copy the Spreadsheet ID from the URL:  
   `https://docs.google.com/spreadsheets/d/YOUR_SPREADSHEET_ID/edit`

## Step 2: Add `Code.gs` to Google Apps Script
1. Inside your spreadsheet, click **Extensions -> Apps Script**.
2. Delete any placeholder code in `Code.gs` and paste the complete contents of [`Code.gs`](./Code.gs) from this repository.
3. Click **Save** (Ctrl+S / Cmd+S).

## Step 3: Configure Script Properties
1. In the Apps Script editor, open **Project Settings** (gear icon on the left sidebar).
2. Scroll down to **Script Properties** and click **Add script property** twice:
   - Property: `SPREADSHEET_ID` -> Value: *paste your Spreadsheet ID from Step 1*
   - Property: `ANALYTICS_SHARED_SECRET` -> Value: *paste a strong random secret (32+ characters)*
3. Save Script Properties.

## Step 4: Deploy Apps Script as a Web App
1. Click **Deploy -> New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Set:
   - **Description:** `ÉCLARIVE Analytics Receiver v1.0`
   - **Execute as:** `Me` (the spreadsheet owner)
   - **Who has access:** `Anyone` (required so Vercel's serverless function can reach the `/exec` endpoint; `doPost` enforces your `ANALYTICS_SHARED_SECRET` before writing anything)
4. Click **Deploy**, authorize permissions if prompted, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## Step 5: Configure Vercel Server-Side Environment Variables
In your Vercel Project Dashboard (**Settings -> Environment Variables**), add:

| Variable | Value |
| --- | --- |
| `ANALYTICS_ENABLED` | `true` |
| `GOOGLE_APPS_SCRIPT_URL` | Your `/exec` URL from Step 4 |
| `ANALYTICS_SHARED_SECRET` | The exact same secret set in Step 3 |

> **Security Note:** Never prefix these variables with `VITE_`. Never commit `.env` files to Git.

## Step 6: Deploy & Verify End-to-End
1. Deploy or redeploy your project on Vercel (`vercel --prod` or push to your connected Git branch).
2. Open the deployed site in a browser, enter a test driver nickname, and choose **CONTINUE WITH ANALYTICS**.
3. Click **PLAY NOW**, drive briefly in Lumière City, and return or pause.
4. Open your Google Spreadsheet:
   - `VISITORS`, `SESSIONS`, `EVENTS`, and `DASHBOARD` tabs are created automatically on the first accepted request.
   - Verify your test visitor row, active playtime counters, session record, and event rows appear.
5. Check Vercel Function Logs (**Deployments -> Functions -> `/api/analytics`**) for safe HTTP 200 status responses without exposed secrets.
