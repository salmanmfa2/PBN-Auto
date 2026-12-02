# Update Notes: Web 1.5.3 (Planned)

This note describes the planned scope for Web 1.5.3. The update is not a claim that 1.5.3 has shipped.

## Analisis Kinerja — Daftar Pegawai

- Add and edit individual employee records within a saved period dataset.
- Use checkbox dropdowns to choose multiple Unit Eselon II, III, IV, and Eselon values for Overview filters.
- Size Daftar Pegawai filter controls to their resizable columns to prevent slider and filter overlap.
- Show the count and unit-total percentage of employees with an exact NPK score of 120 in Unit Eselon II.
- Include NPK in Daftar Pegawai Lite View. In Unit Eselon II, show the NPK Maksimal count in Full View and NPK Maksimal (%) in Lite View; sort each column by its displayed value.
- Add employees either from the employee-reference source saved with that period or by entering the employee identity and data manually.
- Store each record as an independent period snapshot; manual edits do not need to match the reference database.
- Offer existing period category values as dropdown choices while allowing custom values.
- Reject duplicate NIPs within a period, including NIP changes that collide with another record.
- Add a per-record `Formula Used` choice: `70:30`, `90:10`, or `50:50`. The selected ratio is used by both NKP Perhitungan and NKP Akhir and remains selected when that record's scores change. For Eselon II.A and III.A, the default is `50:50` when NKO is below NKP Awal and `90:10` when NKO is above it; users can still change the selection.
- Preserve scores already stored from existing and newly uploaded data during migration. Recalculate derived scores when a record is edited or when the original formula is restored.
- Restore the original formula for the selected period only, using the existing NKP Akhir rule.
- Keep an audit history of record creation, edits, and formula restoration, including the editor, timestamp, and old/new values.
- Restrict record changes and audit access to users with Analisis Kinerja Edit permission.

## Validation scope

- Verify reference lookup uses the employee source saved for the selected period; older datasets without source metadata default to `fetch_pbnopen`.
- Verify duplicate NIPs, formula persistence, score recalculation, period-scoped restoration, and audit history.
- Confirm add/edit controls remain usable in Full View and Lite View.
