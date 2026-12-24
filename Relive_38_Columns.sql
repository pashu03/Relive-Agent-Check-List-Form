-- Run once in the existing Relive database before deploying the new form.
-- Does not remove or decrypt earlier records. Existing access policies are preserved.
begin;
alter table public.relive_submissions alter column owner_id drop not null;
grant select,insert on public.relive_submissions to service_role;
alter table public.relive_submissions
  add column if not exists checklist_date date,
  add column if not exists name text,
  add column if not exists upline_users text,
  add column if not exists firm_name text,
  add column if not exists mobile_number text,
  add column if not exists whatsapp_number text,
  add column if not exists email_id text,
  add column if not exists state text,
  add column if not exists district text,
  add column if not exists taluka text,
  add column if not exists city text,
  add column if not exists pincode text,
  add column if not exists full_address text,
  add column if not exists shop_address text,
  add column if not exists shop_selfie text,
  add column if not exists latitude text,
  add column if not exists longitude text,
  add column if not exists aadhaar_number text,
  add column if not exists aadhaar_front text,
  add column if not exists aadhaar_back text,
  add column if not exists pan_number text,
  add column if not exists pan_front text,
  add column if not exists pan_back text,
  add column if not exists other_document_details text,
  add column if not exists other_document_1 text,
  add column if not exists other_document_2 text,
  add column if not exists bank_type text,
  add column if not exists bank_name text,
  add column if not exists account_number text,
  add column if not exists bank_branch_state text,
  add column if not exists bank_branch text,
  add column if not exists ifsc_code text,
  add column if not exists gps_accuracy_m text,
  add column if not exists gps_captured_at text,
  add column if not exists consent_confirmed boolean,
  add column if not exists saved_at timestamptz,
  add column if not exists submitted_agent_code text,
  add column if not exists agent_name text;
comment on column public.relive_submissions.checklist_date is 'Date. Readable reporting field.';
comment on column public.relive_submissions.name is 'Name. Readable reporting field.';
comment on column public.relive_submissions.upline_users is 'Upline Users. Readable reporting field.';
comment on column public.relive_submissions.firm_name is 'Firm Name. Readable reporting field.';
comment on column public.relive_submissions.mobile_number is 'Mobile No.. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.whatsapp_number is 'WhatsApp No.. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.email_id is 'Email ID. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.state is 'State. Readable reporting field.';
comment on column public.relive_submissions.district is 'District. Readable reporting field.';
comment on column public.relive_submissions.taluka is 'Taluka. Readable reporting field.';
comment on column public.relive_submissions.city is 'City. Readable reporting field.';
comment on column public.relive_submissions.pincode is 'Pincode. Readable reporting field.';
comment on column public.relive_submissions.full_address is 'Full Address. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.shop_address is 'Shop Address. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.shop_selfie is 'Shop Selfie. Private Storage object prefix.';
comment on column public.relive_submissions.latitude is 'Latitude. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.longitude is 'Longitude. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.aadhaar_number is 'Aadhar Number. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.aadhaar_front is 'Aadhar Front. Private Storage object prefix.';
comment on column public.relive_submissions.aadhaar_back is 'Aadhar Back. Private Storage object prefix.';
comment on column public.relive_submissions.pan_number is 'PAN Number. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.pan_front is 'PAN Front. Private Storage object prefix.';
comment on column public.relive_submissions.pan_back is 'PAN Back. Private Storage object prefix.';
comment on column public.relive_submissions.other_document_details is 'Other Document Name/Number. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.other_document_1 is 'Other Document 1. Private Storage object prefix.';
comment on column public.relive_submissions.other_document_2 is 'Other Document 2. Private Storage object prefix.';
comment on column public.relive_submissions.bank_type is 'Bank Type. Readable reporting field.';
comment on column public.relive_submissions.bank_name is 'Bank Name. Readable reporting field.';
comment on column public.relive_submissions.account_number is 'Account Number. Encrypted. Base64 IV and ciphertext.';
comment on column public.relive_submissions.bank_branch_state is 'Bank Branch State. Readable reporting field.';
comment on column public.relive_submissions.bank_branch is 'Bank Branch. Readable reporting field.';
comment on column public.relive_submissions.ifsc_code is 'IFSC Code. Readable reporting field.';
comment on column public.relive_submissions.gps_accuracy_m is 'Shop GPS Accuracy (m). Readable reporting field.';
comment on column public.relive_submissions.gps_captured_at is 'Shop GPS Captured At. Readable reporting field.';
comment on column public.relive_submissions.consent_confirmed is 'Consent Confirmed. Readable reporting field.';
comment on column public.relive_submissions.saved_at is 'Saved At. Readable reporting field.';
comment on column public.relive_submissions.submitted_agent_code is 'Agent Code. Self-reported, unverified.';
comment on column public.relive_submissions.agent_name is 'Agent Name. Self-reported, unverified.';
notify pgrst, 'reload schema';
commit;
select count(*) as checklist_columns_expected_38 from information_schema.columns
where table_schema='public' and table_name='relive_submissions' and column_name in ('checklist_date','name','upline_users','firm_name','mobile_number','whatsapp_number','email_id','state','district','taluka','city','pincode','full_address','shop_address','shop_selfie','latitude','longitude','aadhaar_number','aadhaar_front','aadhaar_back','pan_number','pan_front','pan_back','other_document_details','other_document_1','other_document_2','bank_type','bank_name','account_number','bank_branch_state','bank_branch','ifsc_code','gps_accuracy_m','gps_captured_at','consent_confirmed','saved_at','submitted_agent_code','agent_name');
