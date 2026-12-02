import unittest
from datetime import date
from types import SimpleNamespace

from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.history_db import Base
from app.models.mpk_document import MpkDocument
from app.schemas.mpk_document import (
    MpkDocumentCreate,
    MpkDocumentFields,
    MpkDocumentUpdate,
    MpkDocumentVersionCreate,
)
from app.services import mpk_document_service
from app.services.mpk_security import decrypt_document_url


class MpkDocumentServiceTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.db = self.Session()
        self.user = SimpleNamespace(user="admin", name="Administrator")

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def create_document(
        self,
        *,
        name="Naskah MPK",
        cluster="Mutasi",
        custom_cluster=None,
        document_url="https://example.test/document",
        document_password=None,
        document_password_confirm=None,
        high_security_encryption=False,
        last_updated=date(2026, 12, 1),
    ):
        fields = MpkDocumentFields(
            name=name,
            description="Deskripsi dokumen",
            cluster=cluster,
            custom_cluster=custom_cluster,
            document_url=document_url,
            document_password=document_password,
            document_password_confirm=document_password_confirm,
            high_security_encryption=high_security_encryption,
            last_updated=last_updated,
        )
        record, duplicate_warning = mpk_document_service.create_document(
            self.db,
            fields,
            self.user,
        )
        return record, duplicate_warning

    def test_create_document_warns_for_duplicate_name_but_keeps_new_record(self):
        first, first_warning = self.create_document()
        second, second_warning = self.create_document()

        self.assertFalse(first_warning)
        self.assertTrue(second_warning)
        self.assertNotEqual(first.id, second.id)
        first_read = mpk_document_service.record_to_read(self.db, first)
        self.assertFalse(first_read.has_document_password)

    def test_version_control_copies_metadata_and_renumbers_after_delete(self):
        root, _ = self.create_document(
            name="Bahan Mutasi",
            cluster="Other",
            custom_cluster="Mutasi Khusus",
            document_password="Rahasia-MPK",
            document_password_confirm="Rahasia-MPK",
            high_security_encryption=True,
        )
        version_two = mpk_document_service.create_version(
            self.db,
            MpkDocumentVersionCreate(
                source_document_id=root.id,
                document_url="https://example.test/v2",
                password="Rahasia-MPK",
                last_updated=date(2026, 11, 20),
            ),
            self.user,
        )
        version_three = mpk_document_service.create_version(
            self.db,
            MpkDocumentVersionCreate(
                source_document_id=version_two.id,
                document_url="https://example.test/v3",
                password="Rahasia-MPK",
                last_updated=date(2026, 11, 25),
            ),
            self.user,
        )

        self.assertEqual(version_two.version_number, 2)
        self.assertEqual(version_three.version_number, 3)
        self.assertEqual(version_two.base_document_id, root.id)
        self.assertEqual(version_three.base_document_id, root.id)
        self.assertEqual(version_two.name, "Bahan Mutasi")
        self.assertEqual(version_two.custom_cluster, "Mutasi Khusus")
        self.assertTrue(root.document_password_hash.startswith("$argon2id$"))
        self.assertNotEqual(root.document_password_hash, "Rahasia-MPK")
        self.assertTrue(root.document_url.startswith("fernet:v1:"))
        self.assertNotEqual(root.document_url, "https://example.test/document")
        self.assertEqual(
            version_two.document_password_hash,
            root.document_password_hash,
        )
        self.assertTrue(version_two.document_url.startswith("fernet:v1:"))
        self.assertNotEqual(
            version_two.document_url,
            "https://example.test/v2",
        )
        root_read = mpk_document_service.record_to_read(self.db, root)
        self.assertTrue(root_read.has_document_password)
        self.assertTrue(root_read.high_security_encryption)
        self.assertEqual(root_read.document_url, "")
        with self.assertRaises(PermissionError):
            mpk_document_service.open_document(
                self.db,
                root.id,
                "Password-Salah",
            )
        self.assertEqual(
            mpk_document_service.open_document(
                self.db,
                root.id,
                "Rahasia-MPK",
            ),
            "https://example.test/document",
        )

        mpk_document_service.delete_version(
            self.db,
            version_two.id,
            "Rahasia-MPK",
        )
        surviving = self.db.scalars(
            select(MpkDocument).order_by(MpkDocument.version_number.asc())
        ).all()
        self.assertEqual([record.version_number for record in surviving], [1, 2])
        self.assertEqual(
            decrypt_document_url(surviving[1].document_url),
            "https://example.test/v3",
        )

    def test_delete_root_promotes_oldest_surviving_version_and_rebases_versions(self):
        root, _ = self.create_document()
        version_two = mpk_document_service.create_version(
            self.db,
            MpkDocumentVersionCreate(
                source_document_id=root.id,
                document_url="https://example.test/v2",
                last_updated=date(2026, 11, 20),
            ),
            self.user,
        )
        version_three = mpk_document_service.create_version(
            self.db,
            MpkDocumentVersionCreate(
                source_document_id=version_two.id,
                document_url="https://example.test/v3",
                last_updated=date(2026, 11, 25),
            ),
            self.user,
        )

        mpk_document_service.delete_version(self.db, root.id)
        promoted = self.db.get(MpkDocument, version_two.id)
        remaining_three = self.db.get(MpkDocument, version_three.id)

        self.assertIsNotNone(promoted)
        self.assertIsNone(promoted.base_document_id)
        self.assertEqual(promoted.version_number, 1)
        self.assertEqual(remaining_three.base_document_id, promoted.id)
        self.assertEqual(remaining_three.version_number, 2)
        self.assertIsNone(self.db.get(MpkDocument, root.id))

    def test_archive_restore_and_permanent_delete_apply_to_group(self):
        root, _ = self.create_document()
        version_two = mpk_document_service.create_version(
            self.db,
            MpkDocumentVersionCreate(
                source_document_id=root.id,
                document_url="https://example.test/v2",
                last_updated=date(2026, 11, 20),
            ),
            self.user,
        )

        mpk_document_service.archive_document(self.db, version_two.id)
        self.assertTrue(self.db.get(MpkDocument, root.id).is_archived)
        self.assertTrue(self.db.get(MpkDocument, version_two.id).is_archived)

        active = mpk_document_service.list_documents(
            self.db,
            status="active",
        )
        archived = mpk_document_service.list_documents(
            self.db,
            status="archived",
        )
        self.assertEqual(active.total, 0)
        self.assertEqual(archived.total, 2)

        mpk_document_service.restore_document(self.db, root.id)
        self.assertFalse(self.db.get(MpkDocument, root.id).is_archived)
        mpk_document_service.archive_document(self.db, root.id)

        mpk_document_service.permanently_delete_document(self.db, root.id)
        self.assertIsNone(self.db.get(MpkDocument, root.id))
        self.assertIsNone(self.db.get(MpkDocument, version_two.id))

    def test_edit_can_enable_keep_and_disable_high_security(self):
        root, _ = self.create_document(document_url="https://example.test/plain")

        enabled = MpkDocumentUpdate(
            name=root.name,
            description=root.description,
            cluster=root.cluster,
            custom_cluster=None,
            document_url="https://example.test/encrypted",
            document_password="Rahasia-Baru",
            document_password_confirm="Rahasia-Baru",
            high_security_encryption=True,
            last_updated=date.today(),
        )
        updated = mpk_document_service.update_document(
            self.db,
            root.id,
            enabled,
            self.user,
        )

        self.assertTrue(updated.high_security_encryption)
        self.assertTrue(updated.document_password_hash.startswith("$argon2id$"))
        self.assertTrue(updated.document_url.startswith("fernet:v1:"))
        self.assertEqual(
            mpk_document_service.open_document(
                self.db,
                root.id,
                "Rahasia-Baru",
            ),
            "https://example.test/encrypted",
        )

        keep_fields = MpkDocumentUpdate(
            name=root.name,
            description=root.description,
            cluster=root.cluster,
            custom_cluster=None,
            document_url="",
            document_password=None,
            document_password_confirm=None,
            high_security_encryption=True,
            current_password="Rahasia-Baru",
            last_updated=date.today(),
        )
        kept = mpk_document_service.update_document(
            self.db,
            root.id,
            keep_fields,
            self.user,
        )
        self.assertTrue(kept.document_password_hash.startswith("$argon2id$"))
        self.assertEqual(
            mpk_document_service.open_document(
                self.db,
                root.id,
                "Rahasia-Baru",
            ),
            "https://example.test/encrypted",
        )

        disabled = MpkDocumentUpdate(
            name=root.name,
            description=root.description,
            cluster=root.cluster,
            custom_cluster=None,
            document_url="",
            document_password=None,
            document_password_confirm=None,
            high_security_encryption=False,
            current_password="Rahasia-Baru",
            last_updated=date.today(),
        )
        disabled_record = mpk_document_service.update_document(
            self.db,
            root.id,
            disabled,
            self.user,
        )
        self.assertFalse(disabled_record.high_security_encryption)
        self.assertIsNone(disabled_record.document_password_hash)
        self.assertEqual(
            disabled_record.document_url,
            "https://example.test/encrypted",
        )

    def test_custom_cluster_is_required_and_future_date_is_rejected(self):
        with self.assertRaises(ValidationError):
            MpkDocumentCreate(
                name="Dokumen",
                description=None,
                cluster="Other",
                custom_cluster=None,
                document_url="https://example.test",
                last_updated=date.today(),
            )

        with self.assertRaises(ValidationError):
            MpkDocumentCreate(
                name="Dokumen",
                description=None,
                cluster="Kinerja",
                custom_cluster=None,
                document_url="https://example.test",
                last_updated=date(9999, 12, 31),
            )

    def test_high_security_requires_matching_password_confirmation(self):
        with self.assertRaises(ValidationError):
            MpkDocumentCreate(
                name="Dokumen Rahasia",
                description=None,
                cluster="Kinerja",
                custom_cluster=None,
                document_url="https://example.test/secret",
                document_password="Rahasia",
                document_password_confirm="Berbeda",
                high_security_encryption=True,
                last_updated=date.today(),
            )

    def test_protected_mutations_require_current_password(self):
        root, _ = self.create_document(
            name="Dokumen Dilindungi",
            document_url="https://example.test/protected",
            document_password="Password-Asli",
            document_password_confirm="Password-Asli",
            high_security_encryption=True,
        )

        wrong_update = MpkDocumentUpdate(
            name="Diubah Tanpa Izin",
            description=None,
            cluster="Kinerja",
            custom_cluster=None,
            document_url="",
            document_password=None,
            document_password_confirm=None,
            high_security_encryption=True,
            current_password="Password-Salah",
            last_updated=date.today(),
        )
        with self.assertRaises(PermissionError):
            mpk_document_service.update_document(
                self.db,
                root.id,
                wrong_update,
                self.user,
            )

        with self.assertRaises(PermissionError):
            mpk_document_service.refresh_document(
                self.db,
                root.id,
                "Password-Salah",
            )

        with self.assertRaises(PermissionError):
            mpk_document_service.delete_version(
                self.db,
                root.id,
                "Password-Salah",
            )

        with self.assertRaises(PermissionError):
            mpk_document_service.archive_document(
                self.db,
                root.id,
                "Password-Salah",
            )

        with self.assertRaises(PermissionError):
            mpk_document_service.create_version(
                self.db,
                MpkDocumentVersionCreate(
                    source_document_id=root.id,
                    document_url="https://example.test/v2",
                    password="Password-Salah",
                    last_updated=date.today(),
                ),
                self.user,
            )

        with self.assertRaises(ValidationError):
            MpkDocumentCreate(
                name="Dokumen Rahasia",
                description=None,
                cluster="Kinerja",
                custom_cluster=None,
                document_url="https://example.test/secret",
                document_password=None,
                document_password_confirm=None,
                high_security_encryption=True,
                last_updated=date.today(),
            )


if __name__ == "__main__":
    unittest.main()
