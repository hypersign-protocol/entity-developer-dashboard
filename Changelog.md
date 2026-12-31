# Changelog

## [Unreleased]

## [3.19.0] - 2026-12-31

### Added
- Added a Consent section to the ID service menu, after Business, with three pages. Dashboard shows how many people were asked and agreed, and the consents recorded per day by notice version. Notices creates, replaces and archives the notices people agree to. Consents lists every request with its status (waiting for the user, agreed or expired), and opens its details so far: what was asked, and once agreed the timeline, signed documents, auditor check and exportable record.
- Team roles can include the consent permissions.

### Changed

- Switched `hs-ssi-sdk` from the npm release to the Hypersign GitHub repository's `master` branch, with Yarn locking the installed snapshot to a specific commit.
- The Create DID panel now generates the method specific ID as a new Ed25519 public key instead of a UUID.

## [3.18.2] - 2026-12-02

### Changed

- DID, schema, and credential list containers now grow with their content up to 600px, keeping pagination closer to shorter lists.
- DID lists on the DID, schema, credential, and app issuer configuration screens now load 10 at a time as users scroll. DID documents are resolved on demand and cached by SSI service to reduce resolve request bursts and prevent DID data from different services from mixing.
- The schema page now displays 10 schemas per page and resolves only the selected page. The credential schema picker loads schemas as the user scrolls and resolves a schema only after selection, reusing its cached document when available.
- The credential page now fetches 10 credentials per page and resolves them sequentially to reduce request bursts.

## [3.18.1] - 2026-11-30

### Fixed

- Company approve and reject actions now use the dedicated `PATCH /api/v1/e-kyb/verification/company/:id/status` endpoint, include rejection reasons and dashboard credentials, and no longer send the SSI access token.
- Team role presets and permission groups now expose `READ_SESSION`, `WRITE_SESSION_DECISION`, and `DELETE_WIDGET_CONFIG`, so the applicable session decision and widget configuration permissions can be assigned.

## [3.18.0] - 2026-11-11
### Added

- Customers can now buy credits themselves from the KYC credits page through a new credit top-up popup. It offers plans per billing region (India in INR, Global in USD), a custom amount, coupons and a link to the Credit Calculator, and payment runs through Razorpay checkout.
- Added invoices: every top-up or recharge creates an invoice, and the invoice PDF can be downloaded from the dashboard.
- Added a Billing Details section in Settings for billing address, GST details and phone number.
- Added a free-credit promotion banner on the KYC credits page. Eligible customers can claim free credits from it.
- Super admin Credit Recharge for ID Service apps now creates an invoice. It can grant free credits, record a payment already received, or create a payment link that adds the credits once the customer pays.
- Added a Payment Links tab in Super Admin tools.
- Added an API Transactions page (`/studio/developer/transactions/:appId`).
- Added PAN verification to the credit calculator.
- Added a 2-step onboarding approval for super admins, and organisation details in Settings.
- Added a phone number input with country codes in onboarding, company verification and billing forms.
- Added an onboarding banner that shows pending onboarding steps.

### Changed

- Services in onboarding are now ordered by region.
- Redesigned Super Admin tools.
- Removed the free-credit banner from the SSI credits dashboard.
- Redesigned popups with a lighter header, rounded corners and an optional footer for actions.
- Sidebar icons for Users, User analytics and KYC widget now match the rest of the menu.
- Removed the unused MDI Light icon font.
- Removed the unused vue-multiselect package.
- Text boxes, text areas and dropdowns now look the same across the dashboard, matching Billing details: Webhook Configuration, Super Admin tools (onboarding approval, credit recharge, payment links, KYB compliance), the KYC and KYB webpage generators, and every Bootstrap form field.
- Phone number fields now match the other fields.
- Dropdowns in Billing details and in the App configuration Issuer configuration tab show their arrow again.
- Invoices now carry the Hypermine logo. The 24×7 human support line is gone, and the email support line shows support@hypersign.id. The terms on the invoice now name Hypermine. Invoices no longer print the billing email; the footer gives support@hypersign.id for questions.
- Searchable and multi-select dropdowns now share one design with search and a checked list (chips when several can be picked): Target Countries in KYC widget restrictions, DID key types and verification relationships, presentation template schemas, and Verification Configuration in the ID Verifier page configuration.

### Fixed

- Fixed payment links for Global customers.
- Fixed invoice details and the credit history table.
- Fixed popups on the Credentials page, where opening Send Credential also opened the other popups.
- Fixed the schema picker in the presentation template form, which did not show up.
- Changing the Issuer DID in App configuration now clears the verification method, so a method from the previous DID can't be saved with the new one.

## [3.17.0] - 2026-10-15

### Changed

- Added new document type `TaxRegistrationDocument`in kyb widget
- Made all document related field configurable
- Added configurable company fields so businesses are asked to provide only the information selected for verification.
- Made compliance check configurable
- Approve and reject button is always visible

## [3.16.0] - 2026-10-09

- Added Id service credit calculator

## [3.15.6] - 2026-10-2

### Changed

- Made website mandatory field in onoarding form
- Added badges in getting started page
- Fixed loader design while login

## [3.15.5] - 2026-10-1

### Changed

- Updated text and action links of getting started page.
- Added ref=memebers to support direct rediction to the team mate tab in setting

## [3.15.4] - 2026-09-30

### Added

- Refactor onboarding page

## [3.15.3] - 2026-09-28

### Added

- Added an inline DNS TXT record guide and domain verification controls to App Configuration.
- Added direct URL access to the General, Domain Verification, and Issuer Configuration tabs.

### Changed

- Redesigned App Configuration into General, Domain Verification, and Issuer Configuration tabs.

## [3.15.2] - 2026-09-21

### Added

- Added user search by name, user ID, session ID, and email.

### Fixed

- Fixed user avatar colors changing while searching.

## [3.15.1] - 2026-09-18

### Fixed

- Fixed login will not allow /studio/login authenticated users

## [3.15.0] - 2026-09-16

### Added

- Improved User and Attempt Details UI.

## [3.15.2] - 2026-09-21

### Added

- Added user search by name, user ID, session ID, and email.

### Fixed

- Fixed user avatar colors changing while searching.

## [3.15.1] - 2026-09-18 

### Fixed

- Fixed login will not allow /studio/login authenticated users

## [3.15.0] - 2026-09-16

### Added

- Improved User and Attempt Details UI.

## [3.14.7] - 2026-09-04

### Added

- User now can create multiple widget configurations for a single kyc app. Each configuration can have its own set of settings, allowing for greater flexibility and customization.

## [3.14.6] - 2026-08-29

### Fixed

- Fixed CI Check for Tag.

### [3.14.4] - 2026-08-27

### Modified

- Updated the credit API to fetch and activate credits from the dashboard instead of for a specific tenant.

### Fixed

- Fixed the exhausted credit color issue in the ID Service dashboard.

### [3.14.3] - 2026-08-25

### Added

- Added jurisdictional restrictions configuration to the ID widget config, including Blocklist/Allowlist strategy selection, searchable ISO alpha-3 country selection, backend payload persistence through `jurisdictionRules`, and hard-reject defaults.

### [3.14.0] - 2026-08-07

### Added

- Added a toggle for mobile-assisted verification.

### [3.13.0] - 2026-07-24

### Added

- Added support for configuring the ID document capture mode through widget configuration.

### [3.12.2] - 2026-07-06

### Fixed

- Fixed a bug where a section was removed from the consent screen.

### [3.12.1] - 2026-07-06

### Changed

- Rearranged the order of the service list.

### [3.12.0]- 2026-07-03

### Added

- Added toggle for requesting fields for selective disclosure

### Fixed

- Fixed a bug where a section was removed from the consent screen.

### [3.11.1] - 2026-06-18

### Added

- Show tile for zkp
- show zkp error message
- change the zkp label to normal user readable text
- added toggle button for widget zkp configure
- Added toggel to disable widget login

### [3.11.0] - 2026-06-18

### Added

- Added toggel to disable widget login

### [3.10.5] - 2026-06-11

### Fixed

- Fixed busines icon

- Fixed some text

### [3.10.4] - 2026-06-10

### Fixed

- PDF unicode font

- UBO Kyc Separation

## [3.10.3] - 2026-06-08

### Fixed

- Fixed error occuring while Approving kyb verification due to wrong token getting passed

## [3.10.2] - 2026-06-04

### Fixed

- Fixed error occuring while registering did using update
- Fixed issue of undefined getting passed as appId
- Fixed issue of token is not getting re-generated in usage page

## [3.10.0] - 2026-06-02

### Added

- Implemetned new role for dashboard access permission

## [3.9.0] - 2026-05-29

### Added

- Implemetned new design for role permission
- Implemented tenant access list

## [3.8.0] - 2026-05-29

### Fixed

- Handled permission denied issue properly
- Rempved Quest from role
- Fixed issue of did update. It was giving sucess even if update failed

### Added

- Implemented remove authenticator
- Implemented categorized role

## [3.7.32] - 2026-05-20

### Fixed

- Fixed the search box on the business page
- Fixed the issue where the name field disappeared when clicking buttons

## [3.7.27] - 2026-05-05

### Fixed

- Domain verification bug fixed.
- While updating the app configuration, the kyc and kyc configuration were not getting updated. This issue has been resolved.
- Removed extra space from the SSI side navigation.

- Hide the on-chain configuration form in the ID-service widget.

- Used hfpopup to show guid for domain verification

- Updating kyc widget once we update domain in appConfig
- Added space in domain verification guid popup
- Updated hf-popup to accept hide event

## [3.7.23] - 2026-04-28

### Added

- Changelog added to the project to track changes and updates.
