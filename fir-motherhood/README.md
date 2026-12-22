# FIR Motherhood

A mobile-first Islamic pregnancy and personal care companion inside the NISCO website repository.

## Foundation
- Rose and ivory responsive interface
- Pregnancy week and estimated due date calculator based on a date entered on the device
- Qur'anic duas with references
- Baby growth information area
- Mother's personal care guidance and warning signs
- Appointment preparation
- Local pregnancy journal
- Birth preparation
- Installable PWA shell

## Privacy and deployment requirements
The NISCO repository is public. Never commit a real user's last menstrual period, pregnancy details, medical records, journal entries or credentials.

This starter stores entries in browser local storage only. It has no authentication, encrypted cloud storage, backup or cross-device sync. Local storage is not a secure medical-record vault.

Do not describe this app as wife-only or private until Cloudflare Access or equivalent server-side authentication protects the /fir-motherhood/ path. Configure and test the access policy before using real personal information. A static Pages preview may otherwise be publicly reachable.

Medical content is general education, not diagnosis or a substitute for antenatal care. Confirm pregnancy dating, screening, supplements and care plans with the maternity clinician.