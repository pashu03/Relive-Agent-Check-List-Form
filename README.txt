RELIVE | Existing Supabase project
1. Already done (24-Dec-2026): Relive_38_Columns.sql has been run; all 38 columns exist. Do not rerun the fresh setup.
2. Vercel deploys the repository root: index.html (the full live form, with Save now writing to Supabase) and api/submit.js + api/connect-device.js. The deploy/ folder is the earlier draft package and is not deployed (.vercelignore). Vercel needs SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY. Keep .env out of git and out of deployment: it contains the secret key. Configure the replacement SUPABASE_SECRET_KEY as a sensitive Production variable in Vercel. Rotate previously disclosed credentials.
3. Test with fictitious information and dummy images. Check the latest row in relive_submissions, then open the same record and photos via All Details with your existing password. Public submissions still need no login. Limit uploads at the Vercel firewall and monitor storage.
4. New public submissions populate 38 columns alongside the original encrypted record for compatibility. Older records keep their encrypted payload. No automatic backfill. The existing agent_code is reserved for authenticated profiles. Use submitted_agent_code for optional agent details. All submissions are unverified. Server time is created_at. saved_at is device time. Keep table access limited to trusted personnel. Names, firm and reporting values are now readable by database users with row access. Treat text as untrusted when exporting to spreadsheets.
5. The 11 encrypted columns use the record key and separate random IVs. Each contains base64(iv).base64(ciphertext), using the existing detailsAAD with part column:<column name>. Use All Details to read the original complete record. Seven photo columns reference encrypted chunk folders inside relive-encrypted. They are not public URLs. Empty optional fields are null.

Date -> checklist_date
Name -> name
Upline Users -> upline_users
Firm Name -> firm_name
Mobile No. -> mobile_number (encrypted)
WhatsApp No. -> whatsapp_number (encrypted)
Email ID -> email_id (encrypted)
State -> state
District -> district
Taluka -> taluka
City -> city
Pincode -> pincode
Full Address -> full_address (encrypted)
Shop Address -> shop_address (encrypted)
Shop Selfie -> shop_selfie (storage)
Latitude -> latitude (encrypted)
Longitude -> longitude (encrypted)
Aadhar Number -> aadhaar_number (encrypted)
Aadhar Front -> aadhaar_front (storage)
Aadhar Back -> aadhaar_back (storage)
PAN Number -> pan_number (encrypted)
PAN Front -> pan_front (storage)
PAN Back -> pan_back (storage)
Other Document Name/Number -> other_document_details (encrypted)
Other Document 1 -> other_document_1 (storage)
Other Document 2 -> other_document_2 (storage)
Bank Type -> bank_type
Bank Name -> bank_name
Account Number -> account_number (encrypted)
Bank Branch State -> bank_branch_state
Bank Branch -> bank_branch
IFSC Code -> ifsc_code
Shop GPS Accuracy (m) -> gps_accuracy_m
Shop GPS Captured At -> gps_captured_at
Consent Confirmed -> consent_confirmed
Saved At -> saved_at
Agent Code -> submitted_agent_code
Agent Name -> agent_name