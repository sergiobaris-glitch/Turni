# Security Specification - SmartShift Manager

## Data Invariants
1. **Employees:** Must have a valid name, unique email, and recognized role ('Dipendente', 'Amministratore', 'Supervisore').
2. **Shifts:** Must be linked to a valid employee ID and have a valid date and time range.
3. **Settings:** Only one 'global' settings document exists. Max hours and min rest must be positive integers.
4. **Auth:** Only authenticated users can read or write data.

## The "Dirty Dozen" Payloads (PERMISSION_DENIED expected)
1. **Employee Identity Spoofing:** Creating an employee doc with a different user's UID (if we used UID, but here we use generated IDs).
2. **Shift Data Poisoning:** Sending a 1MB string in the `date` field.
3. **Invalid Role Injection:** Setting an employee role to 'GodMode'.
4. **Settings Overwrite:** Trying to create a second settings document named 'hacking'.
5. **Unauthorized Shift Delete:** Deleting a shift without being signed in.
6. **Ghost Employee:** Creating a shift for an employee ID that doesn't exist (though rules check for valid format).
7. **Invalid Timestamp:** Manually setting `createdAt` to a date in the past (if enforced).
8. **Negative Work Hours:** Setting `maxHoursPerShift` to -10.
9. **Employee Email Hijack:** Updating another employee's email without permissions.
10. **State Shortcut:** Setting a shift `type` to 'AdminPrivileges'.
11. **PII Leak:** Attempting to list all employees without being signed in.
12. **Recursive Cost Attack:** Sending a document with 10,000 fields to the `settings/global` doc.

## Test Strategy
Manual verification using the Firebase emulator or rules simulator in the console is recommended. Proactive monitoring of `handleFirestoreError` logs in the console.
