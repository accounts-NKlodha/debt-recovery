# Database Schema Design - CA Debt Recovery Manager

## Mongoose Schema Definitions

The MongoDB backend consists of the following core collections. Each document uses standard MongoDB Object IDs, timestamps, and is structurally validated.

### 1. clients
- `_id`: ID
- `firmName`: String
- `email`: String (validated format)
- `mobile`: String (with country code, e.g., `+919876543210`)
- `gstin`: String (validated 15-char)
- `udyamNumber`: String (validated format)
- `address`: String
- `assignedManager`: String
- `status`: String enum (`active`, `suspended`, `onboarding`)
- `createdAt`, `updatedAt`

### 2. clientContacts
- `_id`: ID
- `clientId`: Client ID
- `name`: String
- `email`: String
- `mobile`: String
- `designation`: String

### 3. debtors
- `_id`: ID
- `clientId`: Client ID
- `name`: String
- `gstin`: String (optional)
- `email`: String
- `mobile`: String
- `address`: String
- `status`: String enum (`active`, `disputed`, `blacklisted`)

### 4. debtorContacts
- `_id`: ID
- `debtorId`: Debtor ID
- `name`: String
- `email`: String
- `mobile`: String

### 5. invoices
- `_id`: ID
- `clientId`: Client ID
- `debtorId`: Debtor ID
- `invoiceNumber`: String
- `invoiceDate`: Date
- `dueDate`: Date
- `taxableAmountPaise`: Number (Integer)
- `cgstPaise`: Number (Integer)
- `sgstPaise`: Number (Integer)
- `igstPaise`: Number (Integer)
- `totalAmountPaise`: Number (Integer)
- `outstandingAmountPaise`: Number (Integer)
- `status`: String enum (`draft`, `pending_review`, `approved`, `disputed`, `cancelled`, `paid`)
- `extractedFields`: Object (source locations, confidence levels)
- `fileHash`: String (SHA-256 for duplicate checking)
- `filePath`: String

### 6. ledgerEntries
- `_id`: ID
- `clientId`: Client ID
- `debtorId`: Debtor ID
- `invoiceId`: Invoice ID (optional)
- `entryType`: String enum (`receipt`, `credit_note`, `debit_note`, `tds_adjustment`)
- `amountPaise`: Number (Integer)
- `entryDate`: Date
- `referenceNumber`: String

### 7. recoveryCases
- `_id`: ID
- `clientId`: Client ID
- `debtorId`: Debtor ID
- `invoiceIds`: Array of Invoice IDs
- `status`: String enum (`draft`, `awaiting_review`, `awaiting_client_approval`, `recovery_approved`, `communication_scheduled`, `reminder_sent`, `gst_preparation`, `seven_day_wait`, `msme_review`, `awaiting_approval`, `partly_paid`, `disputed`, `fully_recovered`, `closed`)
- `assignedExecutive`: String
- `nextActionDate`: Date
- `promiseToPayDate`: Date
- `notes`: Array of String
- `disputed`: Boolean

### 8. clientDocuments
- `_id`: ID
- `clientId`: Client ID
- `documentType`: String enum (`roadmap`, `engagement_letter`, `checklist`)
- `filePath`: String
- `generatedAt`: Date
- `status`: String

### 9. communications
- `_id`: ID
- `clientId`: Client ID
- `debtorId`: Debtor ID (optional)
- `type`: String enum (`whatsapp`, `email`)
- `recipient`: String
- `templateName`: String
- `variables`: Object
- `status`: String enum (`queued`, `sent`, `delivered`, `failed`)
- `sentAt`: Date
- `errorMessage`: String

### 10. scheduledJobs
- `_id`: ID
- `jobType`: String
- `payload`: Object
- `scheduledFor`: Date
- `status`: String enum (`pending`, `running`, `completed`, `failed`, `catchup`)
- `runAt`: Date
- `errorMessage`: String
- `retryCount`: Number

### 11. auditLogs
- `_id`: ID
- `clientId`: Client ID (optional)
- `action`: String
- `details`: Object
- `user`: String
- `timestamp`: Date

### 12. applicationSettings
- `key`: String (Unique)
- `value`: Object

## Secret Management
- Credential values (e.g. passwords, API secrets) are **never** stored directly in the plain Mongo collections.
- Secure adapter interfaces will mock secret injection. In production, Windows Credential Manager or an encrypted system keychain must be leveraged.
