# Update Notes: Web 1.6.0

## Bahan Pendukung MPK

- Replaces the previous Bahan Pendukung MPK placeholder with a functional document library.
- Supports new documents and version control records.
- New documents start at `v1`; version control creates separate `v2`, `v3`, and subsequent rows linked to the selected document.
- Version creation copies Name, Description, and Cluster from the selected source while allowing a new Document Link and Last Updates date.
- Editing a version updates only the selected version row.
- Deleting a version removes that row and renumbers all remaining active versions in the document group.
- Deleting the base `v1` row promotes the oldest surviving version to the base record and rebinds remaining versions.
- Supports clusters for Mutasi, Kinerja, Grading, Research, IT, and a free-text Other cluster.
- Supports search, cluster filters, active/archived/all status filters, cluster-then-name sorting, and paginated separate version rows.
- Supports archive/restore for the whole document group and permanent deletion only for archived document groups.
- Warns, but does not block, when a new document has the same name as an existing document.
- Supports a per-record `High Security Encryption` toggle.
- When enabled, the form requires matching Password and Confirm Password fields. The password is hashed with Argon2 and never returned or displayed.
- The document link is also stored encrypted, and clicking **Buka** requires the matching password before the decrypted link is returned.
- Without High Security Encryption, the document uses the normal plaintext-link workflow.
- Protected Edit, Delete, Archive, Restore, Permanent Delete, Refresh Last Updates, and Version Control mutations require the current password and are enforced by backend authorization.
- Each version row has its own per-row refresh action that sets Last Updates to the current date.
- `MPK_DOCUMENT_ENCRYPTION_KEY` should be configured in `backend/.env` with a stable, backed-up secret for production. Changing or losing the key makes existing encrypted links undecryptable.
- The document password does not derive or replace the server encryption key.
- The UI warns that a forgotten password cannot be recovered or displayed; the affected record must be deleted and recreated.
- Version rows copy the source record's security mode, password hash, and encrypted-link protection.
- Stores creator/editor names and timestamps and rejects future Last Updates dates.
- External document links are not restricted to OneDrive domains or a fixed link format.

## Validation scope

- Verify v1/v2/v3 creation, source metadata copying, selected-version editing, and version renumbering after deletion.
- Verify archive/restore affects all versions and permanent delete is blocked for active documents.
- Verify custom cluster storage/filtering, duplicate-name warnings, date limits, and menu Edit/View permissions.
- Verify wrong-password rejection for open, edit, version creation, refresh, delete, archive, restore, and permanent-delete mutations.
- Verify Fernet ciphertext at rest, Argon2 password hashes, and server-key stability across restarts.
